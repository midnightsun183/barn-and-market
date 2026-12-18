// The two tests everything else rests on. Both find tables and commands by
// themselves, so a new one fails here until someone says who may use it.
import { read, sql } from "@bam/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as commands from "../src/commands/index.ts";
import type { Actor, Command, Person } from "../src/command.ts";
import { anonymous, createWorld, system, usdaRow, type World } from "./setup.ts";

let w: World;
let owner: Person, stranger: Person, admin: Person;
let mine: { id: string; slug: string };
beforeAll(async () => {
  w = await createWorld();
  [owner, stranger, admin] = [await w.user(), await w.user(), await w.admin()];
  mine = await w.ok(commands.createSeller, owner, {
    name: "Hidden Hollow", kind: "farm", town: "Ithaca", state: "NY", address: "1 Private Lane", visibility: "on_acceptance",
  });
  const product = await w.ok(commands.saveProduct, owner, { sellerId: mine.id, name: "Eggs", unit: "dozen", price: "6" });
  const pickup = await w.ok(commands.addPickupDate, owner, { sellerId: mine.id, date: "2027-02-16", startsAt: "09:00", endsAt: "12:00" });
  await w.ok(commands.setStock, owner, { sellerId: mine.id, pickupDateId: pickup.id, items: [{ productId: product.id, available: 10 }] });
  await w.ok(commands.placeReservation, stranger, {
    orderId: crypto.randomUUID(), pickupDateId: pickup.id, shopperName: "Stranger", items: [{ productId: product.id, quantity: 1 }],
  });
  const row = usdaRow({ listing_name: "Seeded One" });
  await w.seed([row]);
  const seeded = await w.farm("Seeded One");
  await w.ok(commands.startClaim, stranger, { sellerId: seeded.id });
  await w.ok(commands.requestRemoval, anonymous, { sellerId: seeded.id, email: "a@b.co", clientKey: "t" });
  await w.ok(commands.recordJob, system, { job: "x", phase: "ok" });
});
afterAll(() => w.close());

// What each role can see. "no" = no rights at all, 0 = allowed but sees nothing.
type Seen = "no" | "none" | "some";
const tables: Record<string, [signedOut: Seen, stranger: Seen, owner: Seen, admin: Seen]> = {
  seller_accounts: ["some", "some", "some", "some"],
  places: ["some", "some", "some", "some"],
  towns: ["some", "some", "some", "some"],
  zip_codes: ["some", "some", "some", "some"],
  private_places: ["none", "none", "some", "none"],
  profiles: ["none", "some", "some", "some"],
  memberships: ["none", "none", "some", "some"],
  admins: ["none", "none", "none", "some"],
  claims: ["none", "some", "none", "some"],
  removal_requests: ["none", "none", "none", "some"],
  audit_log: ["none", "none", "none", "none"],
  notices: ["none", "none", "none", "some"],
  job_runs: ["none", "none", "none", "some"],
  seeded_farms: ["no", "no", "no", "no"],
  removed_farms: ["no", "no", "no", "no"],
  rate_events: ["no", "no", "no", "no"],
  auth_deletions: ["no", "no", "no", "no"],
  products: ["some", "some", "some", "some"],
  pickup_dates: ["some", "some", "some", "some"],
  stock_days: ["some", "some", "some", "some"],
  stock_events: ["none", "none", "some", "some"],
  orders: ["none", "some", "some", "some"],
  order_items: ["none", "some", "some", "some"],
};

describe("every table x every role", () => {
  it("lists every table", async () => {
    const { rows } = await sql<{ name: string }>`select tablename as name from pg_tables where schemaname = 'public'`.execute(w.db);
    expect(rows.map((r) => r.name).sort()).toEqual(Object.keys(tables).sort());
  });

  it("has row-level security on every table", async () => {
    const { rows } = await sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`.execute(w.db);
    expect(rows).toEqual([]);
  });

  it("gives browsers and the reader no way to write, and browsers no way to read", async () => {
    const { rows } = await sql`
      select grantee, table_name, privilege_type from information_schema.role_table_grants
      where table_schema = 'public' and (grantee in ('anon', 'authenticated', 'PUBLIC') or (grantee = 'app_reader' and privilege_type <> 'SELECT'))`.execute(w.db);
    expect(rows).toEqual([]);
  });

  it.each(Object.entries(tables))("%s", async (table, expected) => {
    const seen: Seen[] = [];
    for (const id of [null, stranger.id, owner.id, admin.id]) {
      seen.push(
        await read(w.db, id, async (trx): Promise<Seen> => {
          const { rows } = await sql`select 1 from ${sql.table(table)} limit 1`.execute(trx);
          return rows.length > 0 ? "some" : "none";
        }).catch((e: Error) => (/permission denied/.test(e.message) ? "no" : Promise.reject(e))),
      );
    }
    expect(seen).toEqual(expected);
  });

  it("never lets a claimant read the code hash", async () => {
    await expect(read(w.db, stranger.id, (trx) => sql`select code_hash from claims`.execute(trx))).rejects.toThrow(/permission denied/);
  });
  it("never shows notice contents, even to admins", async () => {
    await expect(read(w.db, admin.id, (trx) => sql`select data from notices`.execute(trx))).rejects.toThrow(/permission denied/);
  });
  it("refuses to store a hidden address in the public table", async () => {
    await expect(
      w.db.updateTable("places").set({ public_address: "1 Private Lane" }).where("seller_account_id", "=", mine.id).execute(),
    ).rejects.toThrow(/hidden_address_stays_private/);
  });
});

describe("every command x every role", () => {
  type Role = "anonymous" | "stranger" | "owner" | "admin" | "system";
  const signedIn: Role[] = ["stranger", "owner", "admin"];
  const everyone: Role[] = ["anonymous", ...signedIn, "system"];
  const id = "00000000-0000-4000-8000-000000000000";
  const details = { name: "Test Farm", town: "Ithaca", state: "NY" };

  // Allowed means "not refused for who they are". The command may still fail for another reason.
  const who: Record<string, { allowed: Role[]; input: () => unknown }> = {
    ensureProfile: { allowed: signedIn, input: () => ({}) },
    updateProfile: { allowed: signedIn, input: () => ({ displayName: "A" }) },
    createSeller: { allowed: signedIn, input: () => ({ ...details, kind: "farm" }) },
    updateSeller: { allowed: ["owner"], input: () => ({ ...details, sellerId: mine.id }) },
    removeSeller: { allowed: ["owner"], input: () => ({ sellerId: mine.id, confirm: "not the name" }) },
    startClaim: { allowed: signedIn, input: () => ({ sellerId: id }) },
    verifyClaim: { allowed: signedIn, input: () => ({ claimId: id, code: "000000" }) },
    requestClaimReview: { allowed: signedIn, input: () => ({ sellerId: id, evidence: "I run this farm" }) },
    reviewClaim: { allowed: ["admin"], input: () => ({ claimId: id, decision: "reject", reason: "test" }) },
    requestRemoval: { allowed: everyone, input: () => ({ sellerId: id, email: "a@b.co", clientKey: "k" }) },
    reviewRemoval: { allowed: ["admin"], input: () => ({ requestId: id, decision: "reject", reason: "test" }) },
    sendContactMessage: { allowed: everyone, input: () => ({ email: "a@b.co", message: "Hello there, friends", clientKey: "k2" }) },
    takeNotices: { allowed: ["system"], input: () => ({ max: 1 }) },
    finishNotice: { allowed: ["system"], input: () => ({ id, attempts: 1, error: null }) },
    recordJob: { allowed: ["system"], input: () => ({ job: "t", phase: "ok" }) },
    findLateJobs: { allowed: ["system"], input: () => ({ expected: { t: 5 } }) },
    cleanUp: { allowed: ["system"], input: () => ({}) },
    finishAuthDeletion: { allowed: ["system"], input: () => ({ userId: id }) },
    importUsdaBatch: { allowed: ["system"], input: () => ({ source: "x", kind: "csa", farms: [] }) },
    saveTowns: { allowed: ["system"], input: () => ({}) },
    saveProduct: { allowed: ["owner"], input: () => ({ sellerId: mine.id, productId: id, name: "Kale", unit: "bunch", price: "3" }) },
    archiveProduct: { allowed: ["owner"], input: () => ({ sellerId: mine.id, productId: id }) },
    addPickupDate: { allowed: ["owner"], input: () => ({ sellerId: mine.id, date: "2027-03-01", startsAt: "09:00", endsAt: "10:00" }) },
    removePickupDate: { allowed: ["owner"], input: () => ({ sellerId: mine.id, pickupDateId: id }) },
    setStock: { allowed: ["owner"], input: () => ({ sellerId: mine.id, pickupDateId: id, items: [] }) },
    updateReservation: { allowed: ["owner"], input: () => ({ sellerId: mine.id, orderId: id, to: "confirmed" }) },
    placeReservation: { allowed: signedIn, input: () => ({ orderId: id, pickupDateId: id, shopperName: "A", items: [{ productId: id, quantity: 1 }] }) },
    cancelReservation: { allowed: signedIn, input: () => ({ orderId: id }) },
    deleteAccount: { allowed: signedIn, input: () => ({ confirm: "DELETE" }) }, // last: it closes these accounts
  };
  const all = Object.values(commands).filter((c): c is Command & typeof c => typeof c === "object" && "allow" in c);

  it("lists every command", () => {
    expect(all.map((c) => c.name).sort()).toEqual(Object.keys(who).sort());
  });

  it.each(Object.keys(who))("%s", async (name) => {
    const command = all.find((c) => c.name === name) as Command;
    const actors: Record<Role, Actor> = { anonymous, stranger, owner, admin, system };
    const allowed: Role[] = [];
    for (const role of everyone) {
      const result = await w.run(command, actors[role], who[name]?.input());
      expect(result.ok ? "" : result.error.code).not.toBe("invalid_input");
      if (result.ok || !["not_authorized", "session_expired"].includes(result.error.code)) allowed.push(role);
    }
    expect(allowed.sort()).toEqual([...(who[name]?.allowed ?? [])].sort());
  });

  it("locks out a deleted account that still has a session", async () => {
    const result = await w.run(commands.createSeller, owner, { ...details, kind: "farm" });
    expect(result).toMatchObject({ ok: false, error: { code: "session_expired" } });
  });
});
