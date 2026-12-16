import { Kysely, PostgresDialect, sql, type Transaction } from "kysely";
import pg from "pg";
import type { DB } from "./types.ts";

export type Database = Kysely<DB>;
export type Tx = Transaction<DB>;
export type { DB } from "./types.ts";
export type { Kysely, Transaction } from "kysely";
export { sql } from "kysely";

/** Cloudflare's socket says this when it closes a connection on purpose. */
const CLOSED_ON_PURPOSE = "This socket has been closed.";

/**
 * `maxUses: 1` closes each connection after one transaction. Cloudflare Workers need that:
 * a connection opened for one visitor can't be used for the next.
 *
 * The error listener matters. A connection can fail while it waits unused (the database
 * restarts, the network drops). The pool then replaces it, but with no listener Node
 * treats the error as unhandled and stops the whole server.
 */
export function createPool(connectionString: string, max = 5, options: { maxUses?: number; log?: (entry: object) => void } = {}): pg.Pool {
  const pool = new pg.Pool({ connectionString, max, maxUses: options.maxUses, connectionTimeoutMillis: 8_000 });
  const log = options.log ?? ((entry) => console.warn(JSON.stringify(entry)));
  pool.on("error", (error) => {
    if (error.message !== CLOSED_ON_PURPOSE) log({ level: "warn", event: "db.connection_lost", message: error.message });
  });
  return pool;
}

export function createDatabase(connectionString: string, max = 5, options: { maxUses?: number } = {}): Database {
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool: createPool(connectionString, max, options) }) });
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
