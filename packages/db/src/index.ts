import { Kysely, PostgresDialect, sql, type Transaction } from "kysely";
import pg from "pg";
import type { DB } from "./types.ts";

export type Database = Kysely<DB>;
export type Tx = Transaction<DB>;
export type { DB } from "./types.ts";
export type { Kysely, Transaction } from "kysely";
export { sql } from "kysely";

export function createDatabase(connectionString: string, max = 5): Database {
  return new Kysely<DB>({
    dialect: new PostgresDialect({
      pool: new pg.Pool({ connectionString, max, connectionTimeoutMillis: 8_000, statement_timeout: undefined }),
    }),
  });
}

// Settings are "set local", so they end with the transaction and can't leak to the
// next person using the same pooled connection.
async function begin(trx: Tx, role: "app_reader" | "app_writer", userId: string | null) {
  await sql`select set_config('search_path', 'public, extensions', true),
                   set_config('app.user_id', ${userId ?? ""}, true),
                   set_config('statement_timeout', '10s', true),
                   set_config('role', ${role}, true)`.execute(trx);
}

/** Read as one person. RLS decides which rows come back. */
export function read<T>(db: Database, userId: string | null, fn: (trx: Tx) => Promise<T>): Promise<T> {
  return db.transaction().execute(async (trx) => {
    await begin(trx, "app_reader", userId);
    return fn(trx);
  });
}

/** Write. Only packages/domain/src/commands may import this; lint enforces it. */
export function write<T>(db: Database, userId: string | null, fn: (trx: Tx) => Promise<T>): Promise<T> {
  return db.transaction().execute(async (trx) => {
    await begin(trx, "app_writer", userId);
    return fn(trx);
  });
}
