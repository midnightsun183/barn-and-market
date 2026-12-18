// What a farm sells and when: products, pickup times and how many are available.
import { sql } from "@bam/db";
import { z } from "zod";
import { defineCommand, person } from "../command.ts";
import { InvalidInputError, InvalidTransitionError, NotFoundError } from "../errors.ts";
import { addDays, todayEastern, toCents, UNITS } from "../rules/shop.ts";

const MAX_PRODUCTS = 200;
const MAX_UPCOMING_PICKUPS = 20;
const DAYS_AHEAD = 90;

const id = z.uuid();
const productFields = {
  sellerId: id,
  name: z.string().trim().min(2, "Please enter a name.").max(80, "Please use 80 characters or fewer."),
  unit: z.enum(UNITS, "Please choose a unit."),
  price: z.string().transform((v, ctx) => {
    const cents = toCents(v);
    if (cents === null) ctx.addIssue({ code: "custom", message: "Please enter a price like 3.50." });
    return cents ?? z.NEVER;
  }),
  description: z.string().trim().max(500, "Please use 500 characters or fewer.").default(""),
};

export const saveProduct = defineCommand({
  name: "saveProduct",
  input: z.object({ ...productFields, productId: id.optional() }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const values = { name: input.name, unit: input.unit, price_cents: input.price, description: input.description };
    if (input.productId) {
      const row = await ctx.trx
        .updateTable("products")
        .set(values)
        .where("id", "=", input.productId)
        .where("seller_account_id", "=", input.sellerId)
        .where("archived_at", "is", null)
        .returning("id")
        .executeTakeFirst();
      if (!row) throw new NotFoundError("That product");
      return { id: row.id };
    }
    const { count } = await ctx.trx
      .selectFrom("products")
      .select((eb) => eb.fn.countAll<string>().as("count"))
      .where("seller_account_id", "=", input.sellerId)
      .where("archived_at", "is", null)
      .executeTakeFirstOrThrow();
    if (Number(count) >= MAX_PRODUCTS) throw new InvalidInputError({ form: `You can list up to ${MAX_PRODUCTS} products. Remove one you no longer sell first.` });
    return ctx.trx.insertInto("products").values({ ...values, seller_account_id: input.sellerId }).returning("id").executeTakeFirstOrThrow();
  },
});

export const archiveProduct = defineCommand({
  name: "archiveProduct",
  input: z.object({ sellerId: id, productId: id }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    // Past reservations keep their own copy of the name and price.
    const row = await ctx.trx
      .updateTable("products")
      .set({ archived_at: ctx.now })
      .where("id", "=", input.productId)
      .where("seller_account_id", "=", input.sellerId)
      .where("archived_at", "is", null)
      .returning("id")
      .executeTakeFirst();
    if (!row) throw new NotFoundError("That product");
    return null;
  },
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Please enter a time like 09:00.");

export const addPickupDate = defineCommand({
  name: "addPickupDate",
  input: z
    .object({
      sellerId: id,
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a date."),
      startsAt: time,
      endsAt: time,
      whereNote: z.string().trim().max(200, "Please use 200 characters or fewer.").default("").transform((v) => v || "At the farm"),
      atFarm: z.boolean().default(true),
    })
    .refine((v) => v.endsAt > v.startsAt, { path: ["endsAt"], message: "Please end after it starts." }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const today = todayEastern(ctx.now);
    if (input.date < today) throw new InvalidInputError({ date: "Please choose today or a later date." });
    if (input.date > addDays(today, DAYS_AHEAD)) throw new InvalidInputError({ date: `Please choose a date within ${DAYS_AHEAD} days.` });
    const { count } = await ctx.trx
      .selectFrom("pickup_dates")
      .select((eb) => eb.fn.countAll<string>().as("count"))
      .where("seller_account_id", "=", input.sellerId)
      .where("deleted_at", "is", null)
      .where(sql<boolean>`pickup_on >= ${today}::date`)
      .executeTakeFirstOrThrow();
    if (Number(count) >= MAX_UPCOMING_PICKUPS) throw new InvalidInputError({ form: `You can have up to ${MAX_UPCOMING_PICKUPS} upcoming pickup times.` });
    return ctx.trx
      .insertInto("pickup_dates")
      .values({
        seller_account_id: input.sellerId,
        pickup_on: sql`${input.date}::date`,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        where_note: input.whereNote,
        at_farm: input.atFarm,
      })
      .returning("id")
      .executeTakeFirstOrThrow();
  },
});

export const removePickupDate = defineCommand({
  name: "removePickupDate",
  input: z.object({ sellerId: id, pickupDateId: id }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const pickup = await ctx.trx
      .selectFrom("pickup_dates")
      .select("id")
      .where("id", "=", input.pickupDateId)
      .where("seller_account_id", "=", input.sellerId)
      .where("deleted_at", "is", null)
      .forUpdate()
      .executeTakeFirst();
    if (!pickup) throw new NotFoundError("That pickup time");
    const open = await ctx.trx
      .selectFrom("orders")
      .select("id")
      .where("pickup_date_id", "=", input.pickupDateId)
      .where("status", "in", ["requested", "confirmed"])
      .executeTakeFirst();
    if (open) throw new InvalidTransitionError("Cancel or finish its reservations first.");
    await ctx.trx.updateTable("pickup_dates").set({ deleted_at: ctx.now }).where("id", "=", input.pickupDateId).execute();
    return null;
  },
});

/**
 * The farmer types how many more can be reserved. `was` is the number the form showed:
 * a row left as it was isn't written, so saving an old form can't undo a reservation
 * made in the meantime.
 */
export const setStock = defineCommand({
  name: "setStock",
  input: z.object({
    sellerId: id,
    pickupDateId: id,
    items: z
      .array(z.object({ productId: id, available: z.int().min(0).max(9999), was: z.int().min(0).max(9999).optional() }))
      .max(MAX_PRODUCTS),
  }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const { id: actorId } = person(ctx);
    const pickup = await ctx.trx
      .selectFrom("pickup_dates")
      .select("id")
      .where("id", "=", input.pickupDateId)
      .where("seller_account_id", "=", input.sellerId)
      .where("deleted_at", "is", null)
      .executeTakeFirst();
    if (!pickup) throw new NotFoundError("That pickup time");
    const changed = input.items.filter((i) => i.available !== i.was);
    if (changed.length === 0) return { changed: 0 };
    const ids = changed.map((i) => i.productId);
    const live = await ctx.trx
      .selectFrom("products")
      .select("id")
      .where("id", "in", ids)
      .where("seller_account_id", "=", input.sellerId)
      .where("archived_at", "is", null)
      .execute();
    const liveIds = new Set(live.map((p) => p.id));
    const gone = ids.filter((p) => !liveIds.has(p));
    if (gone.length > 0) throw new InvalidInputError(Object.fromEntries(gone.map((p) => [`available.${p}`, "No longer listed."])));
    const current = await ctx.trx
      .selectFrom("stock_days")
      .select(["product_id", "available"])
      .where("pickup_date_id", "=", input.pickupDateId)
      .where("product_id", "in", ids)
      .orderBy("product_id")
      .forUpdate()
      .execute();
    const before = new Map(current.map((r) => [r.product_id, r.available]));
    let count = 0;
    for (const item of changed) {
      const old = before.get(item.productId) ?? 0;
      if (old === item.available && before.has(item.productId)) continue;
      await ctx.trx
        .insertInto("stock_days")
        .values({ product_id: item.productId, pickup_date_id: input.pickupDateId, seller_account_id: input.sellerId, available: item.available })
        .onConflict((c) => c.columns(["product_id", "pickup_date_id"]).doUpdateSet({ available: item.available }))
        .execute();
      await ctx.trx
        .insertInto("stock_events")
        .values({
          seller_account_id: input.sellerId, product_id: item.productId, pickup_date_id: input.pickupDateId,
          change: item.available - old, available_after: item.available, reason: "set", actor_id: actorId,
        })
        .execute();
      count++;
    }
    return { changed: count };
  },
});
