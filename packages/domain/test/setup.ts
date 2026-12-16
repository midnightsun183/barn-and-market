import { sql } from "@bam/db";
import { createTestDatabase, type TestDatabase } from "@bam/db/testing";
import * as commands from "../src/commands/index.ts";
import { execute, type Actor, type Command, type Person, type Result, type Services } from "../src/command.ts";
import { parseUsda, type UsdaFarm } from "../src/usda/parse.ts";
import type { z } from "zod";

export const system: Actor = { type: "system", job: "test" };
export const anonymous: Actor = { type: "anonymous" };

export interface World extends TestDatabase {
  services: Services;
  clock: { now: Date };
  run<S extends z.ZodType, T>(command: Command<S, T>, actor: Actor, input: unknown): Promise<Result<T>>;
  ok<S extends z.ZodType, T>(command: Command<S, T>, actor: Actor, input: unknown): Promise<T>;
  user(): Promise<Person>;
  admin(): Promise<Person>;
  seed(rows: Record<string, string>[], source?: string, kind?: "csa" | "market" | "stand"): ReturnType<World["importRaw"]>;
  importRaw(farms: UsdaFarm[], source: string, kind: string): Promise<Record<string, number>>;
  farm(name: string): Promise<{ id: string; slug: string; status: string }>;
  lastCode(email: string): Promise<string>;
}

// Towns no other test run would use, so runs can share one database.
export async function createWorld(): Promise<World> {
  const base = await createTestDatabase();
  const clock = { now: new Date("2027-02-15T15:00:00Z") };
  const services: Services = { db: base.db, secret: "test-secret", now: () => clock.now };
  const world: World = {
    ...base,
    services,
    clock,
    run: (command, actor, input) => execute(services, command, actor, input),
    async ok(command, actor, input) {
      const result = await execute(services, command, actor, input);
      if (!result.ok) throw new Error(`${command.name}: ${JSON.stringify(result.error)}`);
      return result.data;
    },
    async user() {
      const u = await base.createUser();
      const actor: Person = { type: "person", ...u };
      await world.ok(commands.ensureProfile, actor, {});
      return actor;
    },
    async admin() {
      const a = await world.user();
      await base.db.insertInto("admins").values({ profile_id: a.id }).execute();
      return a;
    },
    importRaw: (farms, source, kind) => world.ok(commands.importUsdaBatch, system, { source, kind, farms }),
    seed: (rows, source = "csa", kind = "csa") => world.importRaw(parseUsda(rows).farms, source, kind),
    farm: (name) => base.db.selectFrom("seller_accounts").select(["id", "slug", "status"]).where("name", "=", name).executeTakeFirstOrThrow(),
    async lastCode(email) {
      const { rows } = await sql<{ code: string }>`select data->>'code' as code from notices where to_email = ${email} and kind = 'claim_code' order by created_at desc, id desc`.execute(base.db);
      const code = rows.find((r) => r.code)?.code;
      if (!code) throw new Error("no code");
      return code;
    },
  };
  await world.ok(commands.saveTowns, system, {
    towns: [
      { name: "Ithaca", state: "NY", lat: 42.444, lng: -76.5019 },
      { name: "Trumansburg", state: "NY", lat: 42.5423, lng: -76.6661 },
      { name: "Springfield", state: "IL", lat: 39.7817, lng: -89.6501 },
      { name: "Springfield", state: "MA", lat: 42.1015, lng: -72.5898 },
    ],
    zips: [{ code: "14850", lat: 42.4406, lng: -76.4966 }],
  });
  return world;
}

let n = 0;
export function usdaRow(changes: Record<string, string> = {}): Record<string, string> {
  n++;
  return {
    listing_id: `${Date.now()}-${n}`,
    listing_name: `Farm Number ${n}`,
    location_address: "88 Secret Hollow Rd, Ithaca, New York 14850",
    location_x: "-76.4321",
    location_y: "42.4777",
    contact_email: `farm${n}@example.test`,
    media_website: "",
    listing_desc: "Vegetables and eggs.",
    ...changes,
  };
}
