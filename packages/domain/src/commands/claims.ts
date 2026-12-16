// Claiming a farm
//
//   unclaimed --> code emailed to the address on the PUBLIC record
//                   |-- right code ------------------> approved, farm is claimed
//                   |-- 5 wrong codes --> in_review --> a person decides
//             --> no address on record --> in_review --> a person decides
//
// Two people at once: the farm row changes from unclaimed to claimed exactly once.
// The first wins; anyone else still waiting goes to review.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { defineCommand, person, refuse, type Context } from "../command.ts";
import { AlreadyClaimedError, ClaimCodeInvalidError, InvalidTransitionError, NotFoundError } from "../errors.ts";
import { limit } from "../limits.ts";
import { addNotice } from "../notices/add.ts";

const MAX_TRIES = 5;
const CODE_MINUTES = 30;
const hash = (secret: string, claimId: string, code: string) => createHmac("sha256", secret).update(`${claimId}:${code}`).digest("hex");

/** "jane@farm.com" --> "j***@farm.com" */
const maskEmail = (email: string) => email.replace(/^(.)[^@]*/, "$1***");

async function unclaimedSeller(ctx: Context, sellerId: string) {
  const seller = await ctx.trx
    .selectFrom("seller_accounts")
    .select(["id", "name", "status"])
    .where("id", "=", sellerId)
    .where("status", "!=", "removed")
    .forUpdate()
    .executeTakeFirst();
  if (!seller) throw new NotFoundError("That farm");
  if (seller.status !== "unclaimed") throw new AlreadyClaimedError();
  return seller;
}

async function openClaim(ctx: Context, sellerId: string, profileId: string) {
  return ctx.trx
    .selectFrom("claims")
    .selectAll()
    .where("seller_account_id", "=", sellerId)
    .where("profile_id", "=", profileId)
    .where("status", "in", ["code_sent", "in_review"])
    .forUpdate()
    .executeTakeFirst();
}

async function award(ctx: Context, claim: { id: string; seller_account_id: string; profile_id: string }) {
  const won = await ctx.trx
    .updateTable("seller_accounts")
    .set({ status: "claimed", claimed_at: ctx.now })
    .where("id", "=", claim.seller_account_id)
    .where("status", "=", "unclaimed")
    .returning("slug")
    .executeTakeFirst();
  if (!won) throw new AlreadyClaimedError();
  await ctx.trx
    .insertInto("memberships")
    .values({ profile_id: claim.profile_id, seller_account_id: claim.seller_account_id, role: "owner" })
    .execute();
  await ctx.trx.updateTable("claims").set({ status: "approved", code_hash: null }).where("id", "=", claim.id).execute();
  await ctx.trx
    .updateTable("claims")
    .set({ status: "in_review", code_hash: null })
    .where("seller_account_id", "=", claim.seller_account_id)
    .where("status", "=", "code_sent")
    .execute();
  return won.slug;
}

export const startClaim = defineCommand({
  name: "startClaim",
  input: z.object({ sellerId: z.uuid() }),
  allow: "signed-in",
  async run(ctx, { sellerId }) {
    const { id: profileId } = person(ctx);
    const seller = await unclaimedSeller(ctx, sellerId);
    const existing = await openClaim(ctx, sellerId, profileId);
    if (existing?.status === "in_review") return { next: "in_review" as const, claimId: existing.id };

    const record = await ctx.trx
      .selectFrom("seeded_farms")
      .select("contact_email")
      .where("seller_account_id", "=", sellerId)
      .where("contact_email", "is not", null)
      .orderBy("last_seen_at", "desc")
      .executeTakeFirst();
    if (!record?.contact_email) return { next: "needs_review" as const };

    await limit(ctx.trx, ctx.now, `claim-person:${profileId}`, 5, 24 * 60);
    await limit(ctx.trx, ctx.now, `claim-farm:${sellerId}`, 6, 24 * 60);
    await ctx.trx.insertInto("profiles").values({ id: profileId }).onConflict((c) => c.column("id").doNothing()).execute();

    const id = existing?.id ?? crypto.randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    // Tries are kept when a new code is sent. Otherwise asking again would reset the count.
    const fresh = { status: "code_sent" as const, code_hash: hash(ctx.secret, id, code), code_expires_at: new Date(ctx.now.getTime() + CODE_MINUTES * 60_000) };
    await ctx.trx
      .insertInto("claims")
      .values({ id, seller_account_id: sellerId, profile_id: profileId, ...fresh })
      .onConflict((c) => c.column("id").doUpdateSet(fresh))
      .execute();
    await addNotice(ctx.trx, {
      key: `claim-code:${id}:${crypto.randomUUID()}`,
      kind: "claim_code",
      to: record.contact_email,
      data: { farm: seller.name, code, minutes: CODE_MINUTES },
    });
    return { next: "enter_code" as const, claimId: id, sentTo: maskEmail(record.contact_email) };
  },
});

export const verifyClaim = defineCommand({
  name: "verifyClaim",
  input: z.object({ claimId: z.uuid(), code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.") }),
  allow: "signed-in",
  async run(ctx, { claimId, code }) {
    const found = await ctx.trx
      .selectFrom("claims")
      .select("seller_account_id")
      .where("id", "=", claimId)
      .where("profile_id", "=", person(ctx).id)
      .executeTakeFirst();
    if (!found) throw new NotFoundError("That claim");
    // Same order everywhere, farm first and then claim, so two claims can't block each other.
    await unclaimedSeller(ctx, found.seller_account_id);
    const claim = await ctx.trx.selectFrom("claims").selectAll().where("id", "=", claimId).forUpdate().executeTakeFirstOrThrow();
    if (claim.status !== "code_sent" || !claim.code_hash || !claim.code_expires_at) {
      throw new InvalidTransitionError("This claim is being reviewed by our team. We'll email you when it's decided.");
    }
    if (claim.code_expires_at <= ctx.now) return refuse(new ClaimCodeInvalidError("That code has expired. Ask for a new one."));

    const right = timingSafeEqual(Buffer.from(claim.code_hash), Buffer.from(hash(ctx.secret, claim.id, code)));
    if (!right) {
      const attempts = claim.attempts + 1;
      const locked = attempts >= MAX_TRIES;
      await ctx.trx
        .updateTable("claims")
        .set(locked ? { attempts, status: "in_review", code_hash: null } : { attempts })
        .where("id", "=", claim.id)
        .execute();
      const left = MAX_TRIES - attempts;
      return refuse(
        new ClaimCodeInvalidError(
          locked ? "That code isn't right. Our team will review this claim and email you." : `That code isn't right. You have ${left} ${left === 1 ? "try" : "tries"} left.`,
        ),
      );
    }
    return { slug: await award(ctx, claim), sellerId: claim.seller_account_id };
  },
});

export const requestClaimReview = defineCommand({
  name: "requestClaimReview",
  input: z.object({
    sellerId: z.uuid(),
    evidence: z.string().trim().min(10, "Please tell us how you're connected to this farm.").max(1000, "Please use 1,000 characters or fewer."),
  }),
  allow: "signed-in",
  async run(ctx, { sellerId, evidence }) {
    const { id: profileId } = person(ctx);
    const seller = await unclaimedSeller(ctx, sellerId);
    await limit(ctx.trx, ctx.now, `claim-person:${profileId}`, 5, 24 * 60);
    await ctx.trx.insertInto("profiles").values({ id: profileId }).onConflict((c) => c.column("id").doNothing()).execute();
    const existing = await openClaim(ctx, sellerId, profileId);
    const id = existing?.id ?? crypto.randomUUID();
    const review = { status: "in_review" as const, evidence, code_hash: null };
    await ctx.trx
      .insertInto("claims")
      .values({ id, seller_account_id: sellerId, profile_id: profileId, ...review })
      .onConflict((c) => c.column("id").doUpdateSet(review))
      .execute();
    await addNotice(ctx.trx, { key: `claim-review:${id}`, kind: "team_claim", to: "team", data: { farm: seller.name } });
    return { claimId: id };
  },
});

export const reviewClaim = defineCommand({
  name: "reviewClaim",
  input: z.object({
    claimId: z.uuid(),
    decision: z.enum(["approve", "reject"]),
    reason: z.string().trim().min(3, "Please note the reason.").max(500),
  }),
  allow: "admin",
  async run(ctx, { claimId, decision }) {
    const found = await ctx.trx.selectFrom("claims").select("seller_account_id").where("id", "=", claimId).executeTakeFirst();
    if (!found) throw new NotFoundError("That claim");
    // Farm first, then claim: the same order as verifyClaim.
    const { name } = await ctx.trx.selectFrom("seller_accounts").select("name").where("id", "=", found.seller_account_id).forUpdate().executeTakeFirstOrThrow();
    const claim = await ctx.trx
      .selectFrom("claims")
      .select(["id", "status", "seller_account_id", "profile_id"])
      .where("id", "=", claimId)
      .forUpdate()
      .executeTakeFirstOrThrow();
    if (claim.status !== "in_review") throw new InvalidTransitionError("This claim has already been decided.");
    if (decision === "approve") await award(ctx, claim);
    else await ctx.trx.updateTable("claims").set({ status: "rejected" }).where("id", "=", claimId).execute();
    await addNotice(ctx.trx, {
      key: `claim-result:${claimId}`,
      kind: "claim_result",
      to: { profileId: claim.profile_id },
      data: { farm: name, approved: decision === "approve" },
    });
    return null;
  },
});
