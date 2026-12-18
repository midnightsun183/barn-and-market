// Reservations: a shopper asks for items at one farm's pickup time, the farm answers.
//
//   From        To          Who                     Stock     Email
//   (new)       requested   shopper                 lowered   farm: reservation_new
//   requested   confirmed   farm                              shopper: reservation_confirmed
//   requested   declined    farm                    returned  shopper: reservation_declined
//   requested   cancelled   shopper                 returned  farm: reservation_cancelled
//   confirmed   picked_up   farm
//   confirmed   cancelled   farm (e.g. no-show)     returned  shopper: reservation_cancelled
//   confirmed   cancelled   shopper                 returned  farm: reservation_cancelled
//
// canMove() in rules/shop.ts is the only place that table is checked. Stock, order,
// stock history and email are saved in one transaction; the notices job sends the email.
import { sql, type Tx } from "@bam/db";
import { z } from "zod";
import { defineCommand, person, type Context } from "../command.ts";
import { InvalidInputError, InvalidTransitionError, NotFoundError, PickupClosedError } from "../errors.ts";
import { limit } from "../limits.ts";
import { addNotice } from "../notices/add.ts";
import { canMove, formatPickup, isOpen, itemLine, refusedMove, todayEastern, type OrderStatus } from "../rules/shop.ts";

const id = z.uuid();

/** What an email needs to say about one reservation. */
async function describe(trx: Tx, orderId: string) {
  const order = await trx
    .selectFrom("orders as o")
    .innerJoin("seller_accounts as s", "s.id", "o.seller_account_id")
    .innerJoin("pickup_dates as d", "d.id", "o.pickup_date_id")
    .select([
      "o.id", "o.status", "o.shopper_id", "o.shopper_name", "o.note", "o.seller_account_id", "o.pickup_date_id",
      "s.name as farm", "s.slug", "d.where_note", "d.starts_at", "d.ends_at", sql<string>`d.pickup_on::text`.as("pickup_on"),
    ])
    .where("o.id", "=", orderId)
    .executeTakeFirstOrThrow();
  const items = await trx.selectFrom("order_items").select(["name", "unit", "quantity"]).where("order_id", "=", orderId).orderBy("name").execute();
  return { ...order, when: formatPickup({ pickupOn: order.pickup_on, startsAt: order.starts_at, endsAt: order.ends_at }), items: items.map(itemLine).join("\n") };
}
type Described = Awaited<ReturnType<typeof describe>>;

const members = (trx: Tx, sellerId: string) =>
  trx.selectFrom("memberships").select("profile_id").where("seller_account_id", "=", sellerId).execute();

async function tellFarm(trx: Tx, o: Described, who: string) {
  for (const m of await members(trx, o.seller_account_id)) {
    await addNotice(trx, {
      key: `reservation_cancelled:${o.id}:${m.profile_id}`,
      kind: "reservation_cancelled",
      to: { profileId: m.profile_id },
      data: { who, when: o.when, path: `/sell/${o.seller_account_id}/pickups/${o.pickup_date_id}` },
    });
  }
}
async function tellShopper(trx: Tx, o: Described, to: OrderStatus, why = "") {
  if (!o.shopper_id) return;
  const key = `reservation_${to}:${o.id}`;
  const profileId = o.shopper_id;
  if (to === "confirmed")
    await addNotice(trx, { key, kind: "reservation_confirmed", to: { profileId }, data: { farm: o.farm, when: o.when, where: o.where_note, orderId: o.id } });
  else if (to === "declined")
    await addNotice(trx, { key, kind: "reservation_declined", to: { profileId }, data: { farm: o.farm, when: o.when, slug: o.slug } });
  else if (to === "cancelled")
    await addNotice(trx, { key, kind: "reservation_cancelled", to: { profileId }, data: { who: o.farm, when: o.when, path: `/orders/${o.id}`, why } });
}

/** Put a reservation's items back into the farm's stock. Rows are locked in product order, like placeReservation. */
export async function releaseStock(trx: Tx, o: { id: string; seller_account_id: string; pickup_date_id: string }, actorId: string | null) {
  const items = await trx.selectFrom("order_items").select(["product_id", "quantity"]).where("order_id", "=", o.id).orderBy("product_id").execute();
  for (const item of items) {
    const row = await trx
      .updateTable("stock_days")
      .set({ available: sql`least(available + ${item.quantity}, 9999)` })
      .where("product_id", "=", item.product_id)
      .where("pickup_date_id", "=", o.pickup_date_id)
      .returning("available")
      .executeTakeFirst();
    if (!row) continue; // its product was removed with its stock; nothing to return
    await trx
      .insertInto("stock_events")
      .values({
        seller_account_id: o.seller_account_id, product_id: item.product_id, pickup_date_id: o.pickup_date_id,
        change: item.quantity, available_after: row.available, reason: "released", order_id: o.id, actor_id: actorId,
      })
      .execute();
  }
}

async function move(ctx: Context, o: Described, to: OrderStatus) {
  await ctx.trx.updateTable("orders").set({ status: to }).where("id", "=", o.id).execute();
  if (to === "declined" || to === "cancelled") await releaseStock(ctx.trx, o, ctx.actor.type === "person" ? ctx.actor.id : null);
}

export const placeReservation = defineCommand({
  name: "placeReservation",
  input: z.object({
    orderId: id,
    pickupDateId: id,
    shopperName: z.string().trim().min(1, "Please enter your name.").max(80, "Please use 80 characters or fewer."),
    note: z.string().trim().max(500, "Please use 500 characters or fewer.").default(""),
    items: z.array(z.object({ productId: id, quantity: z.int().min(0).max(999) })).max(200),
  }),
  allow: "signed-in",
  async run(ctx, input) {
    const { id: shopperId } = person(ctx);
    // The limit also takes a lock for this shopper, so a double tap waits here and then
    // finds the first tap's order instead of reserving twice.
    await limit(ctx.trx, ctx.now, `reserve:${shopperId}`, 20, 60);
    const existing = await ctx.trx.selectFrom("orders").select("shopper_id").where("id", "=", input.orderId).executeTakeFirst();
    if (existing) {
      if (existing.shopper_id !== shopperId) throw new NotFoundError("That reservation");
      return { orderId: input.orderId };
    }

    const wanted = new Map<string, number>();
    for (const i of input.items) if (i.quantity > 0) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);
    if (wanted.size === 0) throw new InvalidInputError({ form: "Choose at least one item." });

    const pickup = await ctx.trx
      .selectFrom("pickup_dates as d")
      .innerJoin("seller_accounts as s", "s.id", "d.seller_account_id")
      .select(["d.id", "d.seller_account_id", sql<string>`d.pickup_on::text`.as("pickup_on"), "s.name", "s.status"])
      .where("d.id", "=", input.pickupDateId)
      .where("d.deleted_at", "is", null)
      .executeTakeFirst();
    if (!pickup || pickup.status !== "claimed") throw new NotFoundError("That pickup time");
    if (pickup.pickup_on < todayEastern(ctx.now)) throw new PickupClosedError();
    const own = await ctx.trx
      .selectFrom("memberships")
      .select("profile_id")
      .where("profile_id", "=", shopperId)
      .where("seller_account_id", "=", pickup.seller_account_id)
      .executeTakeFirst();
    // Not NotAuthorizedError: the access tests read that as "this role may not use the command".
    if (own) throw new InvalidInputError({ form: "You can't reserve from your own page." });

    const ids = [...wanted.keys()];
    const products = await ctx.trx
      .selectFrom("products")
      .select(["id", "name", "unit", "price_cents"])
      .where("id", "in", ids)
      .where("seller_account_id", "=", pickup.seller_account_id)
      .where("archived_at", "is", null)
      .execute();
    // Locked in product order, so two shoppers reserving the same things can't block each other.
    const stock = await ctx.trx
      .selectFrom("stock_days")
      .select(["product_id", "available"])
      .where("pickup_date_id", "=", pickup.id)
      .where("product_id", "in", ids)
      .orderBy("product_id")
      .forUpdate()
      .execute();
    const left = new Map(stock.map((s) => [s.product_id, s.available]));
    const errors: Record<string, string> = {};
    for (const [productId, quantity] of wanted) {
      const available = left.get(productId) ?? 0;
      if (!products.some((p) => p.id === productId)) errors[`quantity.${productId}`] = "No longer available.";
      else if (available === 0) errors[`quantity.${productId}`] = "Sold out.";
      else if (available < quantity) errors[`quantity.${productId}`] = `Only ${available} left.`;
    }
    if (Object.keys(errors).length > 0) throw new InvalidInputError(errors);

    const total = products.reduce((sum, p) => sum + p.price_cents * (wanted.get(p.id) ?? 0), 0);
    await ctx.trx
      .insertInto("orders")
      .values({
        id: input.orderId, seller_account_id: pickup.seller_account_id, pickup_date_id: pickup.id,
        shopper_id: shopperId, shopper_name: input.shopperName, note: input.note, total_cents: total,
      })
      .execute();
    for (const p of products) {
      const quantity = wanted.get(p.id) ?? 0;
      const available = (left.get(p.id) ?? 0) - quantity;
      await ctx.trx.updateTable("stock_days").set({ available }).where("product_id", "=", p.id).where("pickup_date_id", "=", pickup.id).execute();
      await ctx.trx
        .insertInto("stock_events")
        .values({
          seller_account_id: pickup.seller_account_id, product_id: p.id, pickup_date_id: pickup.id,
          change: -quantity, available_after: available, reason: "reserved", order_id: input.orderId, actor_id: shopperId,
        })
        .execute();
      await ctx.trx
        .insertInto("order_items")
        .values({ order_id: input.orderId, product_id: p.id, seller_account_id: pickup.seller_account_id, name: p.name, unit: p.unit, price_cents: p.price_cents, quantity })
        .execute();
    }

    // Remember the name for next time, if the profile doesn't have one yet.
    await ctx.trx.updateTable("profiles").set({ display_name: input.shopperName }).where("id", "=", shopperId).where("display_name", "=", "").execute();

    const o = await describe(ctx.trx, input.orderId);
    for (const m of await members(ctx.trx, pickup.seller_account_id)) {
      await addNotice(ctx.trx, {
        key: `reservation_new:${o.id}:${m.profile_id}`,
        kind: "reservation_new",
        to: { profileId: m.profile_id },
        data: { shopper: o.shopper_name, when: o.when, items: o.items, note: o.note, sellerId: o.seller_account_id, pickupDateId: o.pickup_date_id },
      });
    }
    return { orderId: input.orderId };
  },
});

/** The farm confirms, declines, marks picked up or cancels. */
export const updateReservation = defineCommand({
  name: "updateReservation",
  input: z.object({ sellerId: id, orderId: id, to: z.enum(["confirmed", "declined", "picked_up", "cancelled"]) }),
  allow: { memberOf: (input) => input.sellerId },
  async run(ctx, input) {
    const row = await ctx.trx
      .selectFrom("orders")
      .select("status")
      .where("id", "=", input.orderId)
      .where("seller_account_id", "=", input.sellerId)
      .forUpdate()
      .executeTakeFirst();
    if (!row) throw new NotFoundError("That reservation");
    if (!canMove(row.status, input.to, "farm")) throw new InvalidTransitionError(refusedMove(row.status));
    const o = await describe(ctx.trx, input.orderId);
    await move(ctx, o, input.to);
    await tellShopper(ctx.trx, o, input.to);
    return { status: input.to };
  },
});

/** The shopper cancels their own reservation. */
export const cancelReservation = defineCommand({
  name: "cancelReservation",
  input: z.object({ orderId: id }),
  allow: "signed-in",
  async run(ctx, input) {
    const { id: shopperId } = person(ctx);
    const row = await ctx.trx
      .selectFrom("orders")
      .select("status")
      .where("id", "=", input.orderId)
      .where("shopper_id", "=", shopperId)
      .forUpdate()
      .executeTakeFirst();
    if (!row) throw new NotFoundError("That reservation");
    if (!canMove(row.status, "cancelled", "shopper")) throw new InvalidTransitionError(refusedMove(row.status));
    const o = await describe(ctx.trx, input.orderId);
    await move(ctx, o, "cancelled");
    await tellFarm(ctx.trx, o, o.shopper_name);
    return { status: "cancelled" as const };
  },
});

/**
 * A page is being removed: cancel what's still open and tell each shopper, so nobody
 * turns up for food that isn't coming. Runs inside removeListing's transaction.
 */
export async function cancelSellerReservations(ctx: Context, sellerId: string) {
  const open = await ctx.trx.selectFrom("orders").select(["id", "status"]).where("seller_account_id", "=", sellerId).where("status", "in", ["requested", "confirmed"]).forUpdate().execute();
  for (const { id: orderId, status } of open) {
    if (!isOpen(status)) continue;
    const o = await describe(ctx.trx, orderId);
    await move(ctx, o, "cancelled");
    await tellShopper(ctx.trx, o, "cancelled", `${o.farm} has closed its page on our site.`);
  }
}

/** An account is being deleted: cancel that person's open reservations and tell each farm. */
export async function cancelShopperReservations(ctx: Context, shopperId: string) {
  const open = await ctx.trx.selectFrom("orders").select("id").where("shopper_id", "=", shopperId).where("status", "in", ["requested", "confirmed"]).forUpdate().execute();
  for (const { id: orderId } of open) {
    const o = await describe(ctx.trx, orderId);
    await move(ctx, o, "cancelled");
    await tellFarm(ctx.trx, o, o.shopper_name);
  }
}
