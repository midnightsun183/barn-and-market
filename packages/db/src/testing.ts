// A throwaway database for tests.
//
//   TEST_DATABASE_URL set   --> a real Supabase test branch, already migrated
//   TEST_DATABASE_URL unset --> PGlite: real Postgres and PostGIS inside Node, no Docker.
//                               One connection only, so it can't prove race conditions.
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { postgis } from "@electric-sql/pglite-postgis";
import { Kysely, PGliteDialect, sql } from "kysely";
import { createDatabase, type Database } from "./index.ts";
import type { DB } from "./types.ts";

const migrations = new URL("../supabase/migrations/", import.meta.url);

/** The parts of Supabase that our migrations rely on. */
const supabaseStandIn = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

export async function createPglite(dataDir?: string): Promise<PGlite> {
  const pglite = await PGlite.create({ dataDir, extensions: { postgis, pg_trgm } });
  const ready = await pglite.query("select 1 from pg_namespace where nspname = 'auth'");
  if (ready.rows.length === 0) {
    await pglite.exec(supabaseStandIn);
    for (const file of (await readdir(migrations)).sort()) {
      await pglite.exec(await readFile(new URL(file, migrations), "utf8"));
    }
  }
  return pglite;
}

export interface TestDatabase {
  db: Database;
  /** True when several connections can really compete. */
  concurrent: boolean;
  createUser(email?: string): Promise<{ id: string; email: string }>;
  close(): Promise<void>;
}

export async function createTestDatabase(): Promise<TestDatabase> {
  const url = process.env.TEST_DATABASE_URL;
  const db: Database = url
    ? createDatabase(url, 20)
    : new Kysely<DB>({ dialect: new PGliteDialect({ pglite: await createPglite() }) });
  return {
    db,
    concurrent: Boolean(url),
    async createUser(email) {
      const id = crypto.randomUUID();
      const address = email ?? `${id}@example.test`;
      await sql`insert into auth.users (id, email) values (${id}, ${address})`.execute(db);
      return { id, email: address };
    },
    close: () => db.destroy(),
  };
}
