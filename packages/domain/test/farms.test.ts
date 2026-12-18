import { sql } from "@bam/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as c from "../src/commands/index.ts";
import { sendNotices, type EmailSender } from "../src/commands/jobs.ts";
import { adminQueues, getSeller, getSellerToEdit, mySellers, parseWhere, resolveWhere, searchDirectory } from "../src/index.ts";
import { anonymous, createWorld, system, usdaRow, type World } from "./setup.ts";

let w: World;
beforeAll(async () => void (w = await createWorld()));
afterAll(() => w.close());
const everythingPublic = async (slug: string) => {
  const { rows } = await sql<{ t: string }>`select row_to_json(s)::text || row_to_json(p)::text || extensions.ST_AsText(p.point::extensions.geometry) as t from seller_accounts s join places p on p.seller_account_id = s.id where s.slug = ${slug}`.execute(w.db);
  return rows[0]?.t ?? "";
};

describe("USDA import", () => {
  it("publishes a farm's town and nothing closer", async () => {
    await w.seed([usdaRow({ listing_name: "Quiet Farm", listing_desc: "Find us at 88 Secret Hollow Rd. Great eggs." })]);
    const farm = await w.farm("Quiet Farm");
    const shown = await everythingPublic(farm.slug);
    expect(shown).toContain("Ithaca");
    expect(shown).not.toMatch(/Secret Hollow|76\.4321|42\.4777|@example/);
    const { rows } = await sql`select 1 from private_places pp join places p on p.id = pp.place_id where p.seller_account_id = ${farm.id}`.execute(w.db);
    expect(rows).toHaveLength(0);
  });
  it("publishes a market's exact address", async () => {
    await w.seed([usdaRow({ listing_name: "Pier Market", location_address: "545 Third St, Ithaca, NY" })], "farmersmarket", "market");
    const market = await getSeller(w.db, (await w.farm("Pier Market")).slug);
    expect(market).toMatchObject({ address: "545 Third St, Ithaca, NY", exact: true, claimed: false });
  });
  it("creates, leaves alone, updates and links", async () => {
    const row = usdaRow({ listing_name: "Cycle Farm" });
    expect(await w.seed([row])).toMatchObject({ created: 1 });
    expect(await w.seed([row])).toMatchObject({ unchanged: 1, created: 0 });
    expect(await w.seed([{ ...row, listing_desc: "New words" }])).toMatchObject({ updated: 1 });
    expect(await w.seed([{ ...row, listing_id: "other" }], "onfarmmarket", "stand")).toMatchObject({ linked: 1, created: 0 });
    expect((await getSeller(w.db, (await w.farm("Cycle Farm")).slug))?.description).toBe("New words");
  });
  it("skips a farm in a town we don't know", async () => {
    expect(await w.seed([usdaRow({ location_address: "1 A St, Nowhereville, NY" })])).toMatchObject({ unknownTown: 1, created: 0 });
  });
  it("keeps link names unique", async () => {
    await w.seed([usdaRow({ listing_name: "Same Name" })]);
    await w.seed([usdaRow({ listing_name: "Same Name", location_address: "1 B St, Trumansburg, NY" })]);
    const { rows } = await sql<{ slug: string }>`select slug from seller_accounts where name = 'Same Name' order by length(slug)`.execute(w.db);
    expect(rows.map((r) => r.slug)).toEqual(["same-name", "same-name-trumansburg-ny"]);
  });
});

describe("claiming", () => {
  const seeded = async (name: string, changes = {}) => {
    const row = usdaRow({ listing_name: name, ...changes });
    await w.seed([row]);
    return { row, farm: await w.farm(name), email: row.contact_email ?? "" };
  };
  const start = async (name: string) => {
    const s = await seeded(name);
    const user = await w.user();
    const started = await w.ok(c.startClaim, user, { sellerId: s.farm.id });
    if (started.next !== "enter_code") throw new Error(started.next);
    return { ...s, user, claimId: started.claimId, sentTo: started.sentTo };
  };

  it("sends a code only to the address on record, then hands over the farm", async () => {
    const s = await start("Claim A");
    expect(s.sentTo).toBe("f***@example.test");
    const done = await w.ok(c.verifyClaim, s.user, { claimId: s.claimId, code: await w.lastCode(s.email) });
    expect(done.slug).toBe(s.farm.slug);
    expect(await getSellerToEdit(w.db, s.user.id, s.farm.id)).toMatchObject({ name: "Claim A" });
    // Still hidden after claiming, until the farm chooses otherwise.
    expect(await getSeller(w.db, s.farm.slug)).toMatchObject({ claimed: true, address: null, visibility: "area" });
  });

  it("is never overwritten by a later USDA refresh", async () => {
    const s = await start("Claim B");
    await w.ok(c.verifyClaim, s.user, { claimId: s.claimId, code: await w.lastCode(s.email) });
    await w.ok(c.updateSeller, s.user, { sellerId: s.farm.id, name: "Claim B", town: "Trumansburg", state: "NY", description: "My words" });
    expect(await w.seed([{ ...s.row, listing_desc: "USDA words", listing_name: "USDA name" }])).toMatchObject({ claimed: 1 });
    expect(await getSeller(w.db, s.farm.slug)).toMatchObject({ name: "Claim B", description: "My words", town: "Trumansburg" });
  });

  it("goes to review after 5 wrong codes, and asking for a new code doesn't reset the count", async () => {
    const s = await start("Claim C");
    const wrong = async () => {
      const right = await w.lastCode(s.email);
      return w.run(c.verifyClaim, s.user, { claimId: s.claimId, code: right === "000000" ? "000001" : "000000" });
    };
    for (let i = 4; i >= 2; i--) expect(await wrong()).toMatchObject({ error: { code: "claim_code_invalid", message: expect.stringContaining(`${i} tries left`) } });
    await w.ok(c.startClaim, s.user, { sellerId: s.farm.id });
    expect(await wrong()).toMatchObject({ error: { message: expect.stringContaining("1 try left") } });
    expect(await wrong()).toMatchObject({ error: { message: expect.stringContaining("review") } });
    expect(await w.run(c.verifyClaim, s.user, { claimId: s.claimId, code: await w.lastCode(s.email) })).toMatchObject({ error: { code: "invalid_transition" } });
    expect(await w.ok(c.startClaim, s.user, { sellerId: s.farm.id })).toMatchObject({ next: "in_review" });
  });

  it("refuses an expired code", async () => {
    const s = await start("Claim D");
    const before = w.clock.now;
    w.clock.now = new Date(before.getTime() + 31 * 60_000);
    expect(await w.run(c.verifyClaim, s.user, { claimId: s.claimId, code: await w.lastCode(s.email) })).toMatchObject({ error: { message: expect.stringContaining("expired") } });
    w.clock.now = before;
  });

  it("refuses someone else's claim", async () => {
    const s = await start("Claim E");
    expect(await w.run(c.verifyClaim, await w.user(), { claimId: s.claimId, code: await w.lastCode(s.email) })).toMatchObject({ error: { code: "not_found" } });
  });

  it("lets exactly one of two people win", async () => {
    const s = await start("Claim F");
    const codeA = await w.lastCode(s.email);
    await w.db.updateTable("notices").set({ data: "{}" }).where("to_email", "=", s.email).execute();
    const rival = await w.user();
    const second = await w.ok(c.startClaim, rival, { sellerId: s.farm.id });
    if (second.next !== "enter_code") throw new Error("expected a code");
    const codeB = await w.lastCode(s.email);
    const results = await Promise.all([
      w.run(c.verifyClaim, s.user, { claimId: s.claimId, code: codeA }),
      w.run(c.verifyClaim, rival, { claimId: second.claimId, code: codeB }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ error: { code: "already_claimed" } });
    const { rows } = await sql<{ status: string }>`select status from claims where seller_account_id = ${s.farm.id} order by status`.execute(w.db);
    expect(rows.map((r) => r.status).sort()).toEqual(["approved", "in_review"]);
  });

  it("needs a person when there's no email on record", async () => {
    const { farm } = await seeded("Claim G", { contact_email: "" });
    const [user, admin] = [await w.user(), await w.admin()];
    expect(await w.ok(c.startClaim, user, { sellerId: farm.id })).toEqual({ next: "needs_review" });
    const { claimId } = await w.ok(c.requestClaimReview, user, { sellerId: farm.id, evidence: "I own it, see our sign" });
    expect((await adminQueues(w.db, admin.id)).claims.map((x) => x.id)).toContain(claimId);
    expect((await adminQueues(w.db, user.id)).claims).toEqual([]);
    await w.ok(c.reviewClaim, admin, { claimId, decision: "approve", reason: "Called the farm" });
    expect((await w.farm("Claim G")).status).toBe("claimed");
    expect(await w.run(c.reviewClaim, admin, { claimId, decision: "reject", reason: "again" })).toMatchObject({ error: { code: "invalid_transition" } });
    const log = await w.db.selectFrom("audit_log").select(["action", "details"]).where("actor_id", "=", admin.id).execute();
    expect(log).toEqual([{ action: "reviewClaim", details: { claimId, decision: "approve", reason: "Called the farm" } }]);
  });

  it("limits how many farms one person can try for in a day", async () => {
    const user = await w.user();
    const codes: string[] = [];
    for (let i = 0; i < 6; i++) {
      const { farm } = await seeded(`Claim Limit ${i}`);
      const r = await w.run(c.startClaim, user, { sellerId: farm.id });
      codes.push(r.ok ? "ok" : r.error.code);
    }
    expect(codes).toEqual(["ok", "ok", "ok", "ok", "ok", "rate_limited"]);
  });
});

describe("removing a farm", () => {
  it("hides it everywhere and never imports it again, even from another directory", async () => {
    const row = usdaRow({ listing_name: "Gone Farm" });
    await w.seed([row]);
    const farm = await w.farm("Gone Farm");
    await w.ok(c.requestRemoval, anonymous, { sellerId: farm.id, email: "me@example.test", clientKey: "r1" });
    const admin = await w.admin();
    const request = (await adminQueues(w.db, admin.id)).removals.find((r) => r.name === "Gone Farm");
    await w.ok(c.reviewRemoval, admin, { requestId: request?.id, decision: "approve", reason: "Owner asked" });
    expect(await getSeller(w.db, farm.slug)).toBeNull();
    expect((await searchDirectory(w.db, { text: "gone farm" })).listings.map((l) => l.name)).not.toContain("Gone Farm");
    expect(await w.seed([{ ...row, listing_desc: "changed" }])).toMatchObject({ removed: 1, created: 0 });
    expect(await w.seed([{ ...row, listing_id: "elsewhere" }], "onfarmmarket", "stand")).toMatchObject({ removed: 1, created: 0 });
  });
});

describe("a seller's own farm", () => {
  const input = { name: "My Place", kind: "farm", town: "ithaca", state: "new york", address: "5 Home Rd" };
  it("keeps a hidden address away from everyone but its team", async () => {
    const [me, other] = [await w.user(), await w.user()];
    const farm = await w.ok(c.createSeller, me, { ...input, visibility: "on_acceptance" });
    expect(await everythingPublic(farm.slug)).not.toContain("5 Home Rd");
    expect((await getSellerToEdit(w.db, me.id, farm.id))?.address).toBe("5 Home Rd");
    expect(await getSellerToEdit(w.db, other.id, farm.id)).toBeNull();
  });
  it("takes the address down again when the farm changes its mind", async () => {
    const me = await w.user();
    const farm = await w.ok(c.createSeller, me, { ...input, name: "Mind Changer", visibility: "exact" });
    expect((await getSeller(w.db, farm.slug))?.address).toBe("5 Home Rd");
    await w.ok(c.updateSeller, me, { ...input, name: "Renamed", sellerId: farm.id, visibility: "area" });
    expect(await getSeller(w.db, farm.slug)).toMatchObject({ name: "Renamed", slug: farm.slug, address: null });
  });
  it("keeps a market's map pin until its address changes", async () => {
    const address = "1 Dock St, Ithaca, NY";
    await w.seed([usdaRow({ listing_name: "Dock Market", location_address: address, contact_email: "" })], "farmersmarket", "market");
    const { id, slug } = await w.farm("Dock Market");
    const [me, admin] = [await w.user(), await w.admin()];
    const { claimId } = await w.ok(c.requestClaimReview, me, { sellerId: id, evidence: "I run this market" });
    await w.ok(c.reviewClaim, admin, { claimId, decision: "approve", reason: "ok!" });
    const edit = { sellerId: id, name: "Dock Market", town: "Ithaca", state: "NY", visibility: "area" };
    await w.ok(c.updateSeller, me, { ...edit, address });
    expect(await getSeller(w.db, slug)).toMatchObject({ address, exact: true, lat: 42.4777 });
    await w.ok(c.updateSeller, me, { ...edit, address: "2 Elsewhere" });
    expect(await getSeller(w.db, slug)).toMatchObject({ address: "2 Elsewhere", exact: false, lat: 42.444 });
  });
  it("explains bad input by field", async () => {
    const me = await w.user();
    expect(await w.run(c.createSeller, me, { ...input, name: " ", state: "ZZ", website: "javascript:alert(1)" })).toMatchObject({
      error: { code: "invalid_input", fields: { name: expect.any(String), state: expect.any(String), website: expect.any(String) } },
    });
    expect(await w.run(c.createSeller, me, { ...input, town: "Atlantis" })).toMatchObject({ error: { code: "unknown_town", fields: { town: expect.any(String) } } });
    expect(await w.run(c.createSeller, me, null)).toMatchObject({ error: { code: "invalid_input" } });
  });
  it("can be taken down by its owner, once the name is typed", async () => {
    const [me, helper] = [await w.user(), await w.user()];
    const farm = await w.ok(c.createSeller, me, { ...input, name: "Closing Up", visibility: "exact" });
    expect(await w.run(c.removeSeller, me, { sellerId: farm.id, confirm: "Closing" })).toMatchObject({ error: { code: "confirm_mismatch", fields: { confirm: expect.any(String) } } });
    expect(await getSeller(w.db, farm.slug)).not.toBeNull();
    expect(await w.run(c.removeSeller, helper, { sellerId: farm.id, confirm: "Closing Up" })).toMatchObject({ error: { code: "not_authorized" } });
    expect(await w.ok(c.removeSeller, me, { sellerId: farm.id, confirm: "  closing   up " })).toEqual({ name: "Closing Up" });
    expect(await getSeller(w.db, farm.slug)).toBeNull();
    expect(await everythingPublic(farm.slug)).not.toContain("5 Home Rd");
    expect(await getSellerToEdit(w.db, me.id, farm.id)).toBeNull();
    expect(await mySellers(w.db, me.id)).toEqual([]);
    expect(await w.run(c.removeSeller, me, { sellerId: farm.id, confirm: "Closing Up" })).toMatchObject({ ok: false });
  });
  it("is taken down when its only owner deletes their account", async () => {
    const me = await w.user();
    const farm = await w.ok(c.createSeller, me, { ...input, name: "Leaving Soon", visibility: "exact" });
    expect(await w.ok(c.deleteAccount, me, { confirm: "DELETE" })).toEqual({ removedFarms: 1 });
    expect(await getSeller(w.db, farm.slug)).toBeNull();
    expect(await everythingPublic(farm.slug)).not.toContain("5 Home Rd");
    expect(await w.ok(c.cleanUp, system, {})).toContainEqual({ user_id: me.id });
  });
});

describe("search", () => {
  beforeAll(async () => {
    await w.seed([usdaRow({ listing_name: "Zebra Berry Patch" }), usdaRow({ listing_name: "Zebra Far Patch", location_address: "1 C St, Springfield, MA" })]);
    await w.ok(c.createSeller, await w.user(), { name: "Comb & Co", kind: "stand", town: "Ithaca", state: "NY", offerings: "Raw honey, duck eggs" });
  });
  const names = async (o: Parameters<typeof searchDirectory>[1]) => (await searchDirectory(w.db, o)).listings.map((l) => l.name);
  it("finds names, offerings and near-misses", async () => {
    expect(await names({ text: "zebra berry" })).toContain("Zebra Berry Patch");
    expect(await names({ text: "honey" })).toEqual(["Comb & Co"]);
    expect(await names({ text: "zebra bery" })).toContain("Zebra Berry Patch");
    expect(await names({ text: "qqqqqq" })).toEqual([]);
  });
  it("treats % and _ as ordinary letters", async () => expect(await names({ text: "%" })).toEqual([]));
  it("puts the nearest first and filters by type", async () => {
    expect(await names({ text: "zebra", near: { lat: 42.1, lng: -72.6 } })).toEqual(["Zebra Far Patch", "Zebra Berry Patch"]);
    expect(await names({ text: "zebra", kinds: ["market"] })).toEqual([]);
  });
  it("pages through results without repeats", async () => {
    const a = await searchDirectory(w.db, { limit: 3 });
    const b = await searchDirectory(w.db, { limit: 3, offset: 3 });
    expect(a.more).toBe(true);
    expect(new Set([...a.listings, ...b.listings].map((l) => l.id)).size).toBe(6);
  });
  it("finds places, and asks when a town name is shared", async () => {
    expect(await resolveWhere(w.db, parseWhere("14850"))).toMatchObject({ found: true });
    expect(await resolveWhere(w.db, parseWhere("ithaca ny"))).toMatchObject({ found: true, center: { label: "Ithaca, NY" } });
    expect(await resolveWhere(w.db, parseWhere("Springfield"))).toEqual({ found: false, reason: "choose", choices: ["Springfield, IL", "Springfield, MA"] });
    expect(await resolveWhere(w.db, parseWhere("00000"))).toEqual({ found: false, reason: "unknown" });
  });
});

describe("sending email", () => {
  const options = (sender: EmailSender) => ({ sender, site: { name: "B", url: "https://b.test" }, teamEmail: "team@b.test", emailOf: async () => "me@b.test" });
  it("sends once, forgets the contents, retries failures and gives up where admins can see", async () => {
    await w.db.updateTable("notices").set({ status: "sent" }).execute();
    const sent: string[] = [];
    const good: EmailSender = { send: async (to) => void sent.push(to) };
    const bad: EmailSender = { send: () => Promise.reject(new Error("provider down")) };
    const contact = (n: number) => w.ok(c.sendContactMessage, anonymous, { email: "x@y.co", message: `Hello number ${n}`, clientKey: `mail${n}` });
    const later = (minutes: number) => void (w.clock.now = new Date(w.clock.now.getTime() + minutes * 60_000));
    later(60 * 24 * 365 * 5); // past the real clock that stamps new rows

    await contact(1);
    expect(await sendNotices(w.services, options(good))).toEqual({ sent: 1, failed: 0 });
    expect(await sendNotices(w.services, options(good))).toEqual({ sent: 0, failed: 0 });
    expect(sent).toEqual(["team@b.test"]);

    await contact(2);
    for (const wait of [6, 31, 1000]) {
      expect(await sendNotices(w.services, options(bad))).toEqual({ sent: 0, failed: 1 });
      expect(await sendNotices(w.services, options(bad))).toEqual({ sent: 0, failed: 0 });
      later(wait);
    }
    expect(await sendNotices(w.services, options(good))).toEqual({ sent: 0, failed: 0 });
    const admin = await w.admin();
    expect((await adminQueues(w.db, admin.id)).failedNotices).toMatchObject([{ kind: "team_contact", last_error: "provider down" }]);
    const { rows } = await sql`select 1 from notices where status <> 'pending' and data <> '{}' and kind = 'team_contact'`.execute(w.db);
    expect(rows).toHaveLength(0);
  });
});

it("limits hold when requests arrive together", async () => {
  const results = await Promise.all(Array.from({ length: 12 }, () => w.run(c.sendContactMessage, anonymous, { email: "x@y.co", message: "Hello out there", clientKey: "burst" })));
  expect(results.filter((r) => r.ok)).toHaveLength(5);
});
