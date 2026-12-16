import { sql, type Tx } from "@bam/db";
import type { NoticeData, NoticeKind } from "./templates.ts";

/** Save a message in the same transaction as the change it's about. The notices job sends it. */
export async function addNotice<K extends NoticeKind>(
  trx: Tx,
  notice: { key: string; kind: K; to: string | { profileId: string }; data: NoticeData[K] },
): Promise<void> {
  // "profile:<id>" is looked up when sending, so we never keep a copy of a sign-in email.
  const to = typeof notice.to === "string" ? notice.to : `profile:${notice.to.profileId}`;
  await trx
    .insertInto("notices")
    .values({ unique_key: notice.key, kind: notice.kind, to_email: to, data: sql`${JSON.stringify(notice.data)}::jsonb` })
    .onConflict((c) => c.column("unique_key").doNothing())
    .execute();
}
