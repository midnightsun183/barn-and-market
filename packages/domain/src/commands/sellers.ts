import { z } from "zod";
import type { Tx } from "@bam/db";
import { defineCommand, person } from "../command.ts";
import { ConfirmMismatchError, NotFoundError } from "../errors.ts";
import { limit } from "../limits.ts";
import { KINDS, slugify } from "../rules/labels.ts";
import { stateCode } from "../rules/states.ts";
import { savePlace } from "./places.ts";
import { removeListing } from "./removals.ts";

const website = z
  .string()
  .trim()
  .max(300, "That address is too long.")
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .refine((v) => v === "" || (URL.canParse(v) && /^https?:$/.test(new URL(v).protocol) && new URL(v).hostname.includes(".")), "Please enter a website like yourfarm.com.")
  .transform((v) => v || null);

const details = {
  name: z.string().trim().min(2, "Please enter a name.").max(120, "Please use 120 characters or fewer."),
  description: z.string().trim().max(2000, "Please use 2,000 characters or fewer.").default(""),
  offerings: z.string().trim().max(500, "Please use 500 characters or fewer.").default(""),
  website: website.default(null),
  town: z.string().trim().min(2, "Please enter a town.").max(80, "That town name is too long."),
  state: z.string().transform((v, ctx) => {
    const code = stateCode(v);
    if (!code) ctx.addIssue({ code: "custom", message: "Please choose a state." });
    return code ?? z.NEVER;
  }),
  address: z.string().trim().max(300, "That address is too long.").default("").transform((v) => v || null),
  visibility: z.enum(["exact", "area", "on_acceptance"]).default("area"),
  paymentNote: z.string().trim().max(300, "Please use 300 characters or fewer.").default(""),
};

/** Public links must never change, so a slug is chosen once and kept through renames. */
export async function newSlug(trx: Tx, name: string, town: string, state: string): Promise<string> {
  const base = slugify(name);
  for (const slug of [base, `${base}-${slugify(`${town} ${state}`)}`]) {
    const taken = await trx.selectFrom("seller_accounts").select("id").where("slug", "=", slug).executeTakeFirst();
    if (!taken) return slug;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

export const createSeller = defineCommand({
  name: "createSeller",
  input: z.object({ ...details, kind: z.enum(KINDS, "Please choose one.") }),
  allow: "signed-in",
  async run(ctx, input) {
    const { id: profileId } = person(ctx);
    await limit(ctx.trx, ctx.now, `create-seller:${profileId}`, 5, 24 * 60);
    await ctx.trx.insertInto("profiles").values({ id: profileId }).onConflict((c) => c.column("id").doNothing()).execute();
    const seller = await ctx.trx
      .insertInto("seller_accounts")
      .values({
        slug: await newSlug(ctx.trx, input.name, input.town, input.state),
        name: input.name,
        kind: input.kind,
        status: "claimed",
        claimed_at: ctx.now,
        description: input.description,
        offerings: input.offerings,
        website_url: input.website,
        payment_note: input.paymentNote,
      })
      .returning(["id", "slug"])
      .executeTakeFirstOrThrow();
    await savePlace(ctx.trx, { id: seller.id, kind: input.kind, claimed: true }, input);
    await ctx.trx.insertInto("memberships").values({ profile_id: profileId, seller_account_id: seller.id, role: "owner" }).execute();
    return seller;
  },
});

export const updateSeller = defineCommand({
  name: "updateSeller",
  input: z.object({ ...details, sellerId: z.uuid() }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const seller = await ctx.trx
      .updateTable("seller_accounts")
      .set({ name: input.name, description: input.description, offerings: input.offerings, website_url: input.website, payment_note: input.paymentNote })
      .where("id", "=", input.sellerId)
      .returning(["id", "slug", "kind"])
      .executeTakeFirstOrThrow();
    await savePlace(ctx.trx, { id: seller.id, kind: seller.kind, claimed: true }, input);
    return { slug: seller.slug };
  },
});

const sameName = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();

/** An owner takes their own page down for good. Typing the page's name guards against the wrong one. */
export const removeSeller = defineCommand({
  name: "removeSeller",
  input: z.object({ sellerId: z.uuid(), confirm: z.string().max(200).default("") }),
  allow: { memberOf: (input) => input.sellerId, role: "owner" },
  async run(ctx, input) {
    const seller = await ctx.trx
      .selectFrom("seller_accounts")
      .select(["name"])
      .where("id", "=", input.sellerId)
      .where("status", "in", ["unclaimed", "claimed"])
      .forUpdate()
      .executeTakeFirst();
    if (!seller) throw new NotFoundError("That page");
    if (!sameName(input.confirm, seller.name)) throw new ConfirmMismatchError(seller.name);
    await removeListing(ctx, input.sellerId);
    await ctx.trx.deleteFrom("memberships").where("seller_account_id", "=", input.sellerId).execute();
    return { name: seller.name };
  },
});
