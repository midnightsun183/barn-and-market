import { sql, type Tx } from "@bam/db";
import { RateLimitError } from "./errors.ts";

/** Allow `max` events per `minutes` for one key. Counted under a lock, so parallel requests can't slip past. */
export async function limit(trx: Tx, now: Date, key: string, max: number, minutes: number): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtext(${key}))`.execute(trx);
  const since = new Date(now.getTime() - minutes * 60_000);
  const { count } = await trx
    .selectFrom("rate_events")
    .select((eb) => eb.fn.countAll<string>().as("count"))
    .where("key", "=", key)
    .where("created_at", ">", since)
    .executeTakeFirstOrThrow();
  if (Number(count) >= max) throw new RateLimitError();
  await trx.insertInto("rate_events").values({ key, created_at: now }).execute();
}
