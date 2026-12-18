import { z } from "zod";
import { defineCommand, type Context } from "../command.ts";
import { InvalidTransitionError, NotFoundError } from "../errors.ts";
import { limit } from "../limits.ts";
import { addNotice } from "../notices/add.ts";
import { cancelSellerReservations } from "./reservations.ts";

/** Take a farm off the site, cancel its open reservations, forget its address and stop it from ever being imported again. */
export async function removeListing(ctx: Context, sellerId: string): Promise<void> {
  await cancelSellerReservations(ctx, sellerId);
  await ctx.trx
    .updateTable("seller_accounts")
    .set({ status: "removed", description: "", offerings: "", website_url: null })
    .where("id", "=", sellerId)
    .execute();
  const place = await ctx.trx.selectFrom("places").select("id").where("seller_account_id", "=", sellerId).executeTakeFirst();
  if (place) {
    await ctx.trx.deleteFrom("private_places").where("place_id", "=", place.id).execute();
    await ctx.trx
      .updateTable("places")
      .set({ visibility: "area", public_address: null, point_is_exact: false })
      .where("id", "=", place.id)
      .execute();
  }
  const sources = await ctx.trx.selectFrom("seeded_farms").select(["source", "source_id"]).where("seller_account_id", "=", sellerId).execute();
  if (sources.length > 0) {
    await ctx.trx
      .insertInto("removed_farms")
      .values(sources)
      .onConflict((c) => c.columns(["source", "source_id"]).doNothing())
      .execute();
    await ctx.trx.updateTable("seeded_farms").set({ contact_email: null }).where("seller_account_id", "=", sellerId).execute();
  }
}

export const requestRemoval = defineCommand({
  name: "requestRemoval",
  input: z.object({
    sellerId: z.uuid(),
    email: z.email("Please enter your email address."),
    reason: z.string().trim().max(1000, "Please use 1,000 characters or fewer.").default(""),
    clientKey: z.string().min(1).max(100),
  }),
  allow: "anyone",
  async run(ctx, input) {
    await limit(ctx.trx, ctx.now, `removal:${input.clientKey}`, 5, 24 * 60);
    const seller = await ctx.trx
      .selectFrom("seller_accounts")
      .select("name")
      .where("id", "=", input.sellerId)
      .where("status", "!=", "removed")
      .executeTakeFirst();
    if (!seller) throw new NotFoundError("That farm");
    const { id } = await ctx.trx
      .insertInto("removal_requests")
      .values({ seller_account_id: input.sellerId, requester_email: input.email, reason: input.reason })
      .returning("id")
      .executeTakeFirstOrThrow();
    await addNotice(ctx.trx, { key: `removal:${id}`, kind: "team_removal", to: "team", data: { farm: seller.name } });
    return null;
  },
});

export const reviewRemoval = defineCommand({
  name: "reviewRemoval",
  input: z.object({
    requestId: z.uuid(),
    decision: z.enum(["approve", "reject"]),
    reason: z.string().trim().min(3, "Please note the reason.").max(500),
  }),
  allow: "admin",
  async run(ctx, { requestId, decision }) {
    const request = await ctx.trx
      .selectFrom("removal_requests")
      .innerJoin("seller_accounts", "seller_accounts.id", "removal_requests.seller_account_id")
      .select(["removal_requests.status", "removal_requests.requester_email", "seller_accounts.id as seller_id", "seller_accounts.name"])
      .where("removal_requests.id", "=", requestId)
      .forUpdate()
      .executeTakeFirst();
    if (!request) throw new NotFoundError("That request");
    if (request.status !== "open") throw new InvalidTransitionError("This request has already been decided.");
    if (decision === "approve") await removeListing(ctx, request.seller_id);
    await ctx.trx
      .updateTable("removal_requests")
      .set({ status: decision === "approve" ? "approved" : "rejected" })
      .where("id", "=", requestId)
      .execute();
    await addNotice(ctx.trx, {
      key: `removal-result:${requestId}`,
      kind: "removal_result",
      to: request.requester_email,
      data: { farm: request.name, approved: decision === "approve" },
    });
    return null;
  },
});

export const sendContactMessage = defineCommand({
  name: "sendContactMessage",
  input: z.object({
    email: z.email("Please enter your email address."),
    message: z.string().trim().min(10, "Please write a little more.").max(3000, "Please use 3,000 characters or fewer."),
    clientKey: z.string().min(1).max(100),
  }),
  allow: "anyone",
  async run(ctx, input) {
    await limit(ctx.trx, ctx.now, `contact:${input.clientKey}`, 5, 60);
    await addNotice(ctx.trx, {
      key: `contact:${crypto.randomUUID()}`,
      kind: "team_contact",
      to: "team",
      data: { email: input.email, message: input.message },
    });
    return null;
  },
});
