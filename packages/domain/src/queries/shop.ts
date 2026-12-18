// Reads for products, pickup times and reservations. Each runs as the person asking,
// so the access rules decide what comes back; a hidden address is only ever returned
// when RLS (read_confirmed_shopper) allows it.
//
// Postgres dates are read as text: the driver turns a `date` into a JS Date at local
// midnight, which can shift the day.
import { read, sql, type Database, type Tx } from "@bam/db";
import type { OrderStatus } from "../rules/shop.ts";

const pickupOn = sql<string>`d.pickup_on::text`.as("pickup_on");
const startsAt = sql<string>`to_char(d.starts_at, 'HH24:MI')`.as("starts_at");
const endsAt = sql<string>`to_char(d.ends_at, 'HH24:MI')`.as("ends_at");

export interface PickupTime {
  id: string;
  pickup_on: string;
  starts_at: string;
  ends_at: string;
  where_note: string;
  at_farm: boolean;
}

/** Products with something left for each of these pickup times. */
async function inStock(trx: Tx, pickupIds: string[]) {
  if (pickupIds.length === 0) return [];
  return trx
    .selectFrom("stock_days as k")
    .innerJoin("products as p", "p.id", "k.product_id")
    .select(["k.pickup_date_id", "p.id", "p.name", "p.unit", "p.price_cents", "p.description", "k.available"])
    .where("k.pickup_date_id", "in", pickupIds)
    .where("k.available", ">", 0)
    .where("p.archived_at", "is", null)
    .orderBy("p.name")
    .execute();
}
export type ShopProduct = Awaited<ReturnType<typeof inStock>>[number];

/** The farm page: up to 6 upcoming pickup times, each with what's left. */
export function getShop(db: Database, userId: string | null, sellerId: string, today: string) {
  return read(db, userId, async (trx) => {
    const pickups: PickupTime[] = await trx
      .selectFrom("pickup_dates as d")
      .select(["d.id", pickupOn, startsAt, endsAt, "d.where_note", "d.at_farm"])
      .where("d.seller_account_id", "=", sellerId)
      .where("d.deleted_at", "is", null)
      .where(sql<boolean>`d.pickup_on >= ${today}::date`)
      .orderBy("d.pickup_on")
      .orderBy("d.starts_at")
      .limit(6)
      .execute();
    const products = await inStock(trx, pickups.map((p) => p.id));
    return pickups.map((p) => ({ ...p, products: products.filter((x) => x.pickup_date_id === p.id) }));
  });
}

/** The reserve page. Null if there's no such pickup time on this farm's page. */
export function getReserveForm(db: Database, userId: string | null, slug: string, pickupDateId: string, today: string) {
  return read(db, userId, async (trx) => {
    const row = await trx
      .selectFrom("pickup_dates as d")
      .innerJoin("seller_accounts as s", "s.id", "d.seller_account_id")
      .innerJoin("places as pl", "pl.seller_account_id", "s.id")
      .select(["d.id", pickupOn, startsAt, endsAt, "d.where_note", "d.at_farm", "s.id as seller_id", "s.name", "s.slug", "pl.town", "pl.state", sql<boolean>`s.status = 'claimed'`.as("claimed")])
      .where("s.slug", "=", slug)
      .where("d.id", "=", pickupDateId)
      .where("d.deleted_at", "is", null)
      .executeTakeFirst();
    if (!row) return null;
    return { ...row, closed: row.pickup_on < today, products: await inStock(trx, [row.id]) };
  });
}

export function sellerProducts(db: Database, userId: string, sellerId: string) {
  return read(db, userId, (trx) =>
    trx
      .selectFrom("products")
      .select(["id", "name", "unit", "price_cents", "description"])
      .where("seller_account_id", "=", sellerId)
      .where("archived_at", "is", null)
      .orderBy(sql`lower(name)`)
      .execute(),
  );
}

export async function sellerProduct(db: Database, userId: string, sellerId: string, productId: string) {
  const row = await read(db, userId, (trx) =>
    trx
      .selectFrom("products")
      .select(["id", "name", "unit", "price_cents", "description"])
      .where("id", "=", productId)
      .where("seller_account_id", "=", sellerId)
      .where("archived_at", "is", null)
      .executeTakeFirst(),
  );
  return row ?? null;
}

const countWhere = (status: OrderStatus) => sql<number>`(select count(*)::int from orders o where o.pickup_date_id = d.id and o.status = ${status})`;

/** Upcoming pickup times with how many reservations wait and how many are confirmed. */
export function sellerPickupDates(db: Database, userId: string, sellerId: string, today: string) {
  return read(db, userId, (trx) =>
    trx
      .selectFrom("pickup_dates as d")
      .select(["d.id", pickupOn, startsAt, endsAt, "d.where_note", "d.at_farm", countWhere("requested").as("waiting"), countWhere("confirmed").as("confirmed")])
      .where("d.seller_account_id", "=", sellerId)
      .where("d.deleted_at", "is", null)
      .where(sql<boolean>`d.pickup_on >= ${today}::date`)
      .orderBy("d.pickup_on")
      .orderBy("d.starts_at")
      .execute(),
  );
}

/** One pickup time, for its farmer: stock per product, reservations newest first, and pack totals. */
export function sellerPickupDate(db: Database, userId: string, sellerId: string, pickupDateId: string) {
  return read(db, userId, async (trx) => {
    const pickup = await trx
      .selectFrom("pickup_dates as d")
      .select(["d.id", pickupOn, startsAt, endsAt, "d.where_note", "d.at_farm"])
      .where("d.id", "=", pickupDateId)
      .where("d.seller_account_id", "=", sellerId)
      .where("d.deleted_at", "is", null)
      // Only its own people: this page lists shoppers' names.
      .where(sql<boolean>`app.is_member(d.seller_account_id)`)
      .executeTakeFirst();
    if (!pickup) return null;
    const stock = await trx
      .selectFrom("products as p")
      .leftJoin("stock_days as k", (j) => j.onRef("k.product_id", "=", "p.id").on("k.pickup_date_id", "=", pickupDateId))
      .select([
        "p.id", "p.name", "p.unit", "p.price_cents",
        sql<number>`coalesce(k.available, 0)`.as("available"),
        sql<number>`coalesce((select sum(i.quantity)::int from order_items i join orders o on o.id = i.order_id
          where i.product_id = p.id and o.pickup_date_id = ${pickupDateId} and o.status in ('requested', 'confirmed')), 0)`.as("reserved"),
      ])
      .where("p.seller_account_id", "=", sellerId)
      .where("p.archived_at", "is", null)
      .orderBy(sql`lower(p.name)`)
      .execute();
    const orders = await trx
      .selectFrom("orders")
      .select(["id", "shopper_name", "note", "status", "total_cents", "created_at"])
      .where("pickup_date_id", "=", pickupDateId)
      .orderBy("created_at", "desc")
      .execute();
    const items = orders.length
      ? await trx.selectFrom("order_items").select(["order_id", "product_id", "name", "unit", "price_cents", "quantity"]).where("order_id", "in", orders.map((o) => o.id)).orderBy("name").execute()
      : [];
    const reservations = orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
    // What to pack: everything still open, by product, using the names as reserved.
    const pack = new Map<string, { name: string; unit: string; quantity: number }>();
    for (const r of reservations) {
      if (r.status !== "requested" && r.status !== "confirmed") continue;
      for (const i of r.items) {
        const line = pack.get(i.product_id) ?? { name: i.name, unit: i.unit, quantity: 0 };
        line.quantity += i.quantity;
        pack.set(i.product_id, line);
      }
    }
    return { pickup, stock, reservations, pack: [...pack.values()].sort((a, b) => a.name.localeCompare(b.name)) };
  });
}

/** How many reservations wait for an answer, for each farm this person runs. */
export async function newReservationCounts(db: Database, userId: string): Promise<Record<string, number>> {
  const rows = await read(db, userId, (trx) =>
    trx
      .selectFrom("orders as o")
      .innerJoin("memberships as m", (j) => j.onRef("m.seller_account_id", "=", "o.seller_account_id").on("m.profile_id", "=", userId))
      .select(["o.seller_account_id", sql<number>`count(*)::int`.as("n")])
      .where("o.status", "=", "requested")
      .groupBy("o.seller_account_id")
      .execute(),
  );
  return Object.fromEntries(rows.map((r) => [r.seller_account_id, r.n]));
}

/**
 * This person's reservations. A farm that has left the site is no longer readable,
 * so its name falls back to a plain description (removal already cancelled anything open).
 */
export function myReservations(db: Database, userId: string) {
  return read(db, userId, (trx) =>
    trx
      .selectFrom("orders as o")
      .innerJoin("pickup_dates as d", "d.id", "o.pickup_date_id")
      .leftJoin("seller_accounts as s", "s.id", "o.seller_account_id")
      .select(["o.id", "o.status", "o.total_cents", "s.name", "s.slug", pickupOn, startsAt, endsAt])
      .where("o.shopper_id", "=", userId)
      .orderBy("d.pickup_on", "desc")
      .orderBy("d.starts_at", "desc")
      .limit(200)
      .execute(),
  );
}

/** One reservation, for the shopper who made it. The address and payment note only once confirmed. */
export async function getReservation(db: Database, userId: string, orderId: string) {
  return read(db, userId, async (trx) => {
    const o = await trx
      .selectFrom("orders as o")
      .innerJoin("pickup_dates as d", "d.id", "o.pickup_date_id")
      .leftJoin("seller_accounts as s", "s.id", "o.seller_account_id")
      .leftJoin("places as pl", "pl.seller_account_id", "o.seller_account_id")
      .leftJoin("private_places as pp", "pp.place_id", "pl.id")
      .select([
        "o.id", "o.status", "o.total_cents", "o.note", "o.shopper_name", "o.created_at", "o.seller_account_id",
        pickupOn, startsAt, endsAt, "d.where_note", "d.at_farm",
        "s.name", "s.slug", "s.payment_note", "pl.town", "pl.state", "pl.public_address", "pp.address as private_address",
      ])
      .where("o.id", "=", orderId)
      .where("o.shopper_id", "=", userId)
      .executeTakeFirst();
    if (!o) return null;
    const items = await trx.selectFrom("order_items").select(["product_id", "name", "unit", "price_cents", "quantity"]).where("order_id", "=", orderId).orderBy("name").execute();
    const confirmed = o.status === "confirmed";
    const { private_address, public_address, payment_note, ...rest } = o;
    return {
      ...rest,
      items,
      // A market or drop-off pickup has its own place in the where note; the farm's address isn't involved.
      address: confirmed && o.at_farm ? (public_address ?? private_address ?? null) : null,
      paymentNote: o.status === "confirmed" || o.status === "picked_up" ? (payment_note ?? "") : null,
    };
  });
}
