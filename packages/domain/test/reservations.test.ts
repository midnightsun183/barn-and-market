// Reservations from start to finish: stock, states, addresses and email.
import { read, sql } from "@bam/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as c from "../src/commands/index.ts";
import type { Person } from "../src/command.ts";
import { getReservation, getShop, myReservations, newReservationCounts, sellerPickupDate } from "../src/queries/shop.ts";
import { renderNotice } from "../src/notices/templates.ts";
import { createWorld, type World } from "./setup.ts";

const TODAY = "2027-02-15"; // the test clock, in US Eastern time
const TOMORROW = "2027-02-16";
const site = { name: "Barn & Market", url: "https://example.test" };

let w: World;
let owner: Person, shopper: Person, other: Person;
let farm: { id: string; slug: string };
let eggs: string, honey: string, pickupId: string;

const available = async (productId: string, pickup = pickupId) =>
  (await w.db.selectFrom("stock_days").select("available").where("product_id", "=", productId).where("pickup_date_id", "=", pickup).executeTakeFirstOrThrow()).available;
const notices = async (kind: string) =>
  (await sql<{ to_email: string; data: Record<string, string> }>`select to_email, data from notices where kind = ${kind} order by created_at, id`.execute(w.db)).rows;
const reserve = (who: Person, items: { productId: string; quantity: number }[], extra: Record<string, unknown> = {}) =>
  w.run(c.placeReservation, who, { orderId: crypto.randomUUID(), pickupDateId: pickupId, shopperName: "Sam", items, ...extra });

beforeAll(async () => {
  w = await createWorld();
  [owner, shopper, other] = [await w.user(), await w.user(), await w.user()];
  farm = await w.ok(c.createSeller, owner, {
    name: "Orchard Hill", kind: "farm", town: "Ithaca", state: "NY", address: "12 Orchard Rd", visibility: "on_acceptance", paymentNote: "Cash or Venmo @orchard-hill",
  });
  eggs = (await w.ok(c.saveProduct, owner, { sellerId: farm.id, name: "Eggs", unit: "dozen", price: "6.00" })).id;
  honey = (await w.ok(c.saveProduct, owner, { sellerId: farm.id, name: "Honey", unit: "jar", price: "$12" })).id;
  pickupId = (await w.ok(c.addPickupDate, owner, { sellerId: farm.id, date: TOMORROW, startsAt: "09:00", endsAt: "12:00", whereNote: "Farm stand" })).id;
  await w.ok(c.setStock, owner, { sellerId: farm.id, pickupDateId: pickupId, items: [{ productId: eggs, available: 10 }, { productId: honey, available: 3 }] });
});
afterAll(() => w.close());

describe("the happy path", () => {
  let orderId: string;

  it("shows the pickup time and what's left on the farm page", async () => {
    const shop = await getShop(w.db, null, farm.id, TODAY);
    expect(shop).toHaveLength(1);
    expect(shop[0]).toMatchObject({ pickup_on: TOMORROW, starts_at: "09:00", ends_at: "12:00", where_note: "Farm stand" });
    expect(shop[0]?.products.map((p) => [p.name, p.available])).toEqual([["Eggs", 10], ["Honey", 3]]);
  });

  it("reserves, lowers the stock and tells the farm", async () => {
    orderId = crypto.randomUUID();
    const input = { orderId, pickupDateId: pickupId, shopperName: "Sam", note: "Call 555-0100", items: [{ productId: eggs, quantity: 4 }] };
    expect(await w.ok(c.placeReservation, shopper, input)).toEqual({ orderId });
    expect(await available(eggs)).toBe(6);
    const order = await w.db.selectFrom("orders").select(["status", "total_cents"]).where("id", "=", orderId).executeTakeFirstOrThrow();
    expect(order).toEqual({ status: "requested", total_cents: 2400 });
    const sent = await notices("reservation_new");
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to_email).toBe(`profile:${owner.id}`);
    expect(renderNotice("reservation_new", sent[0]?.data, site).text).toContain("4 × Eggs (dozen)");

    // A double tap sends the same id: same order, stock untouched.
    expect(await w.ok(c.placeReservation, shopper, input)).toEqual({ orderId });
    expect(await available(eggs)).toBe(6);
    expect(await newReservationCounts(w.db, owner.id)).toEqual({ [farm.id]: 1 });
    // The name is remembered for next time.
    expect((await w.db.selectFrom("profiles").select("display_name").where("id", "=", shopper.id).executeTakeFirstOrThrow()).display_name).toBe("Sam");
  });

  it("won't let someone else reuse that order id", async () => {
    expect(await reserve(other, [{ productId: eggs, quantity: 1 }], { orderId })).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  it("refuses more than is left, saving nothing", async () => {
    const result = await reserve(other, [{ productId: eggs, quantity: 7 }, { productId: honey, quantity: 1 }]);
    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input", fields: { [`quantity.${eggs}`]: "Only 6 left." } } });
    expect(await available(eggs)).toBe(6);
    expect(await available(honey)).toBe(3);
    expect(await reserve(other, [{ productId: eggs, quantity: 0 }])).toMatchObject({ ok: false, error: { fields: { form: "Choose at least one item." } } });
  });

  it("hides the address and payment note until the farm confirms", async () => {
    expect(await getReservation(w.db, shopper.id, orderId)).toMatchObject({ status: "requested", address: null, paymentNote: null });
    expect(await getReservation(w.db, other.id, orderId)).toBeNull();
    await w.ok(c.updateReservation, owner, { sellerId: farm.id, orderId, to: "confirmed" });
    expect(await getReservation(w.db, shopper.id, orderId)).toMatchObject({ status: "confirmed", address: "12 Orchard Rd", paymentNote: "Cash or Venmo @orchard-hill" });
    expect(await getReservation(w.db, other.id, orderId)).toBeNull();
    expect(await notices("reservation_confirmed")).toHaveLength(1);
  });

  it("puts the confirmed order on the pack list", async () => {
    const page = await sellerPickupDate(w.db, owner.id, farm.id, pickupId);
    expect(page?.pack).toEqual([{ name: "Eggs", unit: "dozen", quantity: 4 }]);
    expect(page?.stock.find((s) => s.id === eggs)).toMatchObject({ available: 6, reserved: 4 });
    expect(await sellerPickupDate(w.db, shopper.id, farm.id, pickupId)).toBeNull();
  });

  it("hides the address again once picked up, and then the shopper can't cancel", async () => {
    await w.ok(c.updateReservation, owner, { sellerId: farm.id, orderId, to: "picked_up" });
    expect(await getReservation(w.db, shopper.id, orderId)).toMatchObject({ status: "picked_up", address: null, paymentNote: "Cash or Venmo @orchard-hill" });
    expect(await w.run(c.cancelReservation, shopper, { orderId })).toMatchObject({
      ok: false, error: { code: "invalid_transition", message: "This reservation has already been picked up." },
    });
    // Raw table access agrees with the query: the rule, not just the code, hides it.
    const { rows } = await read(w.db, shopper.id, (trx) => sql`select address from private_places`.execute(trx));
    expect(rows).toEqual([]);
  });
});

describe("giving stock back", () => {
  it("returns stock when a shopper cancels, and tells the farm", async () => {
    const r = await reserve(shopper, [{ productId: honey, quantity: 2 }]);
    if (!r.ok) throw new Error(r.error.message);
    expect(await available(honey)).toBe(1);
    await w.ok(c.cancelReservation, shopper, { orderId: r.data.orderId });
    expect(await available(honey)).toBe(3);
    expect((await notices("reservation_cancelled")).at(-1)?.to_email).toBe(`profile:${owner.id}`);
  });
  it("returns stock when the farm declines", async () => {
    const r = await reserve(other, [{ productId: honey, quantity: 3 }]);
    if (!r.ok) throw new Error(r.error.message);
    expect(await reserve(shopper, [{ productId: honey, quantity: 1 }])).toMatchObject({ ok: false, error: { fields: { [`quantity.${honey}`]: "Sold out." } } });
    await w.ok(c.updateReservation, owner, { sellerId: farm.id, orderId: r.data.orderId, to: "declined" });
    expect(await available(honey)).toBe(3);
    expect(await w.run(c.updateReservation, owner, { sellerId: farm.id, orderId: r.data.orderId, to: "confirmed" })).toMatchObject({
      ok: false, error: { message: "This reservation was already declined." },
    });
  });
  it("writes every change to the stock history", async () => {
    const { rows } = await sql<{ reason: string; n: number }>`select reason, count(*)::int as n from stock_events where product_id = ${honey} group by reason order by reason`.execute(w.db);
    expect(rows).toEqual([{ reason: "released", n: 2 }, { reason: "reserved", n: 2 }, { reason: "set", n: 1 }]);
  });
  it("doesn't let an old quantities form undo a reservation", async () => {
    const r = await reserve(shopper, [{ productId: eggs, quantity: 1 }]);
    if (!r.ok) throw new Error(r.error.message);
    // The farmer's form still shows 6 for eggs and changes only honey.
    await w.ok(c.setStock, owner, { sellerId: farm.id, pickupDateId: pickupId, items: [{ productId: eggs, available: 6, was: 6 }, { productId: honey, available: 5, was: 3 }] });
    expect(await available(eggs)).toBe(5);
    expect(await available(honey)).toBe(5);
    await w.ok(c.cancelReservation, shopper, { orderId: r.data.orderId });
  });
});

describe("refusals", () => {
  it("won't let a farmer reserve from their own page", async () => {
    expect(await reserve(owner, [{ productId: eggs, quantity: 1 }])).toMatchObject({ ok: false, error: { fields: { form: "You can't reserve from your own page." } } });
  });
  it("closes a pickup time once its day has passed", async () => {
    const past = (await w.ok(c.addPickupDate, owner, { sellerId: farm.id, date: TODAY, startsAt: "08:00", endsAt: "09:00" })).id;
    await w.ok(c.setStock, owner, { sellerId: farm.id, pickupDateId: past, items: [{ productId: eggs, available: 5 }] });
    await sql`update pickup_dates set pickup_on = '2027-02-14' where id = ${past}`.execute(w.db);
    expect(await reserve(shopper, [{ productId: eggs, quantity: 1 }], { pickupDateId: past })).toMatchObject({ ok: false, error: { code: "pickup_closed" } });
  });
  it("won't remove a pickup time with open reservations", async () => {
    const r = await reserve(shopper, [{ productId: eggs, quantity: 1 }]);
    if (!r.ok) throw new Error(r.error.message);
    expect(await w.run(c.removePickupDate, owner, { sellerId: farm.id, pickupDateId: pickupId })).toMatchObject({
      ok: false, error: { message: "Cancel or finish its reservations first." },
    });
    await w.ok(c.cancelReservation, shopper, { orderId: r.data.orderId });
  });
  it("refuses bad prices and times", async () => {
    expect(await w.run(c.saveProduct, owner, { sellerId: farm.id, name: "Kale", unit: "bunch", price: "three" })).toMatchObject({ ok: false, error: { fields: { price: "Please enter a price like 3.50." } } });
    expect(await w.run(c.addPickupDate, owner, { sellerId: farm.id, date: TOMORROW, startsAt: "12:00", endsAt: "09:00" })).toMatchObject({ ok: false, error: { fields: { endsAt: "Please end after it starts." } } });
    expect(await w.run(c.addPickupDate, owner, { sellerId: farm.id, date: "2027-02-14", startsAt: "09:00", endsAt: "10:00" })).toMatchObject({ ok: false, error: { fields: { date: "Please choose today or a later date." } } });
  });
});

describe("where the address goes", () => {
  it("never shows the farm's address for a pickup somewhere else", async () => {
    const market = (await w.ok(c.addPickupDate, owner, { sellerId: farm.id, date: TOMORROW, startsAt: "13:00", endsAt: "15:00", whereNote: "Ithaca Farmers Market, booth 12", atFarm: false })).id;
    await w.ok(c.setStock, owner, { sellerId: farm.id, pickupDateId: market, items: [{ productId: eggs, available: 2 }] });
    const r = await reserve(other, [{ productId: eggs, quantity: 1 }], { pickupDateId: market });
    if (!r.ok) throw new Error(r.error.message);
    await w.ok(c.updateReservation, owner, { sellerId: farm.id, orderId: r.data.orderId, to: "confirmed" });
    expect(await getReservation(w.db, other.id, r.data.orderId)).toMatchObject({ status: "confirmed", address: null, where_note: "Ithaca Farmers Market, booth 12", paymentNote: "Cash or Venmo @orchard-hill" });
    const { rows } = await read(w.db, other.id, (trx) => sql`select address from private_places`.execute(trx));
    expect(rows).toEqual([]);
  });
  it("never shows the address of a farm that chose 'town only'", async () => {
    const quiet = await w.ok(c.createSeller, owner, { name: "Quiet Acre", kind: "farm", town: "Ithaca", state: "NY", address: "9 Quiet Ln", visibility: "area" });
    const kale = (await w.ok(c.saveProduct, owner, { sellerId: quiet.id, name: "Kale", unit: "bunch", price: "3" })).id;
    const p = (await w.ok(c.addPickupDate, owner, { sellerId: quiet.id, date: TOMORROW, startsAt: "09:00", endsAt: "10:00" })).id;
    await w.ok(c.setStock, owner, { sellerId: quiet.id, pickupDateId: p, items: [{ productId: kale, available: 2 }] });
    const r = await w.ok(c.placeReservation, other, { orderId: crypto.randomUUID(), pickupDateId: p, shopperName: "Alex", items: [{ productId: kale, quantity: 1 }] });
    await w.ok(c.updateReservation, owner, { sellerId: quiet.id, orderId: r.orderId, to: "confirmed" });
    expect(await getReservation(w.db, other.id, r.orderId)).toMatchObject({ status: "confirmed", address: null });
  });
});

describe("leaving", () => {
  it("cancels a removed farm's open reservations and tells each shopper", async () => {
    const owner2 = await w.user();
    const gone = await w.ok(c.createSeller, owner2, { name: "Last Season Farm", kind: "farm", town: "Ithaca", state: "NY" });
    const beans = (await w.ok(c.saveProduct, owner2, { sellerId: gone.id, name: "Beans", unit: "lb", price: "4" })).id;
    const p = (await w.ok(c.addPickupDate, owner2, { sellerId: gone.id, date: TOMORROW, startsAt: "09:00", endsAt: "10:00" })).id;
    await w.ok(c.setStock, owner2, { sellerId: gone.id, pickupDateId: p, items: [{ productId: beans, available: 4 }] });
    const r = await w.ok(c.placeReservation, shopper, { orderId: crypto.randomUUID(), pickupDateId: p, shopperName: "Sam", items: [{ productId: beans, quantity: 2 }] });
    await w.ok(c.removeSeller, owner2, { sellerId: gone.id, confirm: "Last Season Farm" });
    const order = await w.db.selectFrom("orders").select("status").where("id", "=", r.orderId).executeTakeFirstOrThrow();
    expect(order.status).toBe("cancelled");
    const email = (await notices("reservation_cancelled")).at(-1);
    expect(email?.to_email).toBe(`profile:${shopper.id}`);
    expect(renderNotice("reservation_cancelled", email?.data, site).text).toContain("has closed its page");
    // The shopper's list still shows it, without the farm's name.
    expect((await myReservations(w.db, shopper.id)).find((x) => x.id === r.orderId)).toMatchObject({ status: "cancelled", name: null });
  });
  it("cancels a deleted shopper's open reservations and tells the farm", async () => {
    const leaver = await w.user();
    const r = await w.ok(c.placeReservation, leaver, { orderId: crypto.randomUUID(), pickupDateId: pickupId, shopperName: "Lee", items: [{ productId: eggs, quantity: 1 }] });
    const before = await available(eggs);
    await w.ok(c.deleteAccount, leaver, { confirm: "DELETE" });
    expect((await w.db.selectFrom("orders").select("status").where("id", "=", r.orderId).executeTakeFirstOrThrow()).status).toBe("cancelled");
    expect(await available(eggs)).toBe(before + 1);
    expect((await notices("reservation_cancelled")).at(-1)?.data).toMatchObject({ who: "Lee" });
  });
});

describe("emails", () => {
  it.each([
    ["reservation_new", { shopper: "Sam", when: "Tue", items: "1 × Eggs (dozen)", note: "", sellerId: "s", pickupDateId: "p" }, "/sell/s/pickups/p"],
    ["reservation_confirmed", { farm: "Orchard Hill", when: "Tue", where: "Farm stand", orderId: "o" }, "/orders/o"],
    ["reservation_declined", { farm: "Orchard Hill", when: "Tue", slug: "orchard-hill" }, "/s/orchard-hill"],
    ["reservation_cancelled", { who: "Sam", when: "Tue", path: "/orders/o" }, "/orders/o"],
  ])("renders %s with a working link", (kind, data, path) => {
    const email = renderNotice(kind, data, site);
    expect(email.subject.length).toBeGreaterThan(5);
    expect(email.text).toContain(`${site.url}${path}`);
    expect(email.text).not.toMatch(/undefined|Note: \n/);
  });
});
