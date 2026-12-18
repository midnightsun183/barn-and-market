import { z } from "zod";
import { defineCommand, person } from "../command.ts";
import { removeListing } from "./removals.ts";
import { cancelShopperReservations } from "./reservations.ts";

const displayName = z.string().trim().max(80, "Please use 80 characters or fewer.");

export const ensureProfile = defineCommand({
  name: "ensureProfile",
  input: z.object({ displayName: displayName.default("") }),
  allow: "signed-in",
  async run(ctx, input) {
    const { id } = person(ctx);
    await ctx.trx
      .insertInto("profiles")
      .values({ id, display_name: input.displayName })
      .onConflict((c) => c.column("id").doNothing())
      .execute();
    return ctx.trx.selectFrom("profiles").select(["id", "display_name", "primary_role"]).where("id", "=", id).executeTakeFirstOrThrow();
  },
});

export const updateProfile = defineCommand({
  name: "updateProfile",
  input: z.object({
    displayName: displayName.optional(),
    primaryRole: z.enum(["shopper", "gardener", "grower", "business"], "Please choose one.").optional(),
  }),
  allow: "signed-in",
  async run(ctx, input) {
    const { id } = person(ctx);
    const changes = {
      ...(input.displayName === undefined ? {} : { display_name: input.displayName }),
      ...(input.primaryRole === undefined ? {} : { primary_role: input.primaryRole }),
    };
    await ctx.trx
      .insertInto("profiles")
      .values({ id, ...changes })
      .onConflict((c) => c.column("id").doUpdateSet({ id, ...changes }))
      .execute();
    return null;
  },
});

export const deleteAccount = defineCommand({
  name: "deleteAccount",
  input: z.object({ confirm: z.literal("DELETE", 'Type DELETE to confirm.') }),
  allow: "signed-in",
  async run(ctx) {
    const { id } = person(ctx);
    const owned = await ctx.trx
      .selectFrom("memberships as mine")
      .select("mine.seller_account_id")
      .where("mine.profile_id", "=", id)
      .where("mine.role", "=", "owner")
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom("memberships as other")
              .select("other.profile_id")
              .whereRef("other.seller_account_id", "=", "mine.seller_account_id")
              .where("other.role", "=", "owner")
              .where("other.profile_id", "!=", id),
          ),
        ),
      )
      .execute();
    await cancelShopperReservations(ctx, id);
    for (const { seller_account_id } of owned) await removeListing(ctx, seller_account_id);
    await ctx.trx.deleteFrom("memberships").where("profile_id", "=", id).execute();
    await ctx.trx.deleteFrom("claims").where("profile_id", "=", id).execute();
    await ctx.trx
      .insertInto("profiles")
      .values({ id, deleted_at: ctx.now })
      .onConflict((c) => c.column("id").doUpdateSet({ display_name: "", primary_role: null, deleted_at: ctx.now }))
      .execute();
    await ctx.trx
      .insertInto("auth_deletions")
      .values({ user_id: id })
      .onConflict((c) => c.column("user_id").doNothing())
      .execute();
    return { removedFarms: owned.length };
  },
});
