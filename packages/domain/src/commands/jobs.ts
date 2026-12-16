// Work done on a schedule.
//
// Sending a notice:
//   take due rows (locked, pushed 5 minutes ahead) --> send outside the transaction
//     --> sent:   mark sent, forget the contents
//     --> failed: try again in 5, then 30 minutes; after 3 tries mark failed for admins
// If the site stops halfway, the row becomes due again by itself.
import { sql } from "@bam/db";
import { z } from "zod";
import { defineCommand, execute, type Services } from "../command.ts";
import { renderNotice, type Email, type Site } from "../notices/templates.ts";

const RETRY_MINUTES = [5, 30];

export const takeNotices = defineCommand({
  name: "takeNotices",
  input: z.object({ max: z.number().int().min(1).max(100) }),
  allow: "system",
  async run(ctx, { max }) {
    const due = await ctx.trx
      .selectFrom("notices")
      .select(["id", "unique_key", "kind", "to_email", "data", "attempts"])
      .where("status", "=", "pending")
      .where("next_attempt_at", "<=", ctx.now)
      .orderBy("next_attempt_at")
      .limit(max)
      .forUpdate()
      .skipLocked()
      .execute();
    if (due.length > 0) {
      await ctx.trx
        .updateTable("notices")
        .set({ attempts: sql`attempts + 1`, next_attempt_at: new Date(ctx.now.getTime() + 5 * 60_000) })
        .where("id", "in", due.map((n) => n.id))
        .execute();
    }
    return due.map((n) => ({ ...n, attempts: n.attempts + 1 }));
  },
});

export const finishNotice = defineCommand({
  name: "finishNotice",
  input: z.object({ id: z.uuid(), attempts: z.number().int(), error: z.string().max(500).nullable() }),
  allow: "system",
  async run(ctx, { id, attempts, error }) {
    const wait = RETRY_MINUTES[attempts - 1];
    await ctx.trx
      .updateTable("notices")
      .set(
        error === null
          ? { status: "sent", sent_at: ctx.now, data: sql`'{}'::jsonb`, last_error: null }
          : wait === undefined
            ? { status: "failed", data: sql`'{}'::jsonb`, last_error: error }
            : { last_error: error, next_attempt_at: new Date(ctx.now.getTime() + wait * 60_000) },
      )
      .where("id", "=", id)
      .execute();
    return null;
  },
});

export const recordJob = defineCommand({
  name: "recordJob",
  input: z.object({ job: z.string().min(1).max(60), phase: z.enum(["started", "ok", "failed"]), error: z.string().max(500).optional() }),
  allow: "system",
  async run(ctx, { job, phase, error }) {
    const values =
      phase === "started" ? { last_started_at: ctx.now } : phase === "ok" ? { last_ok_at: ctx.now, last_error: null } : { last_error: error ?? "unknown" };
    await ctx.trx
      .insertInto("job_runs")
      .values({ name: job, ...values })
      .onConflict((c) => c.column("name").doUpdateSet(values))
      .execute();
    return null;
  },
});

/** Jobs that haven't finished when they should have. Empty means all is well. */
export const findLateJobs = defineCommand({
  name: "findLateJobs",
  input: z.object({ expected: z.record(z.string(), z.number().positive()) }),
  allow: "system",
  async run(ctx, { expected }) {
    const rows = await ctx.trx.selectFrom("job_runs").select(["name", "last_ok_at"]).execute();
    const lastOk = new Map(rows.map((r) => [r.name, r.last_ok_at]));
    return Object.entries(expected)
      .filter(([job, minutes]) => (lastOk.get(job)?.getTime() ?? 0) < ctx.now.getTime() - minutes * 60_000)
      .map(([job]) => job);
  },
});

export const cleanUp = defineCommand({
  name: "cleanUp",
  input: z.object({}),
  allow: "system",
  async run(ctx) {
    await ctx.trx.deleteFrom("rate_events").where("created_at", "<", new Date(ctx.now.getTime() - 2 * 86_400_000)).execute();
    return ctx.trx.selectFrom("auth_deletions").select("user_id").limit(100).execute();
  },
});

export const finishAuthDeletion = defineCommand({
  name: "finishAuthDeletion",
  input: z.object({ userId: z.uuid() }),
  allow: "system",
  async run(ctx, { userId }) {
    await ctx.trx.deleteFrom("auth_deletions").where("user_id", "=", userId).execute();
    return null;
  },
});

export interface EmailSender {
  /** `key` lets the email provider ignore a repeat of the same message. */
  send(to: string, email: Email, key: string): Promise<void>;
}

export async function sendNotices(
  services: Services,
  options: { sender: EmailSender; site: Site; teamEmail: string; emailOf: (profileId: string) => Promise<string | null> },
): Promise<{ sent: number; failed: number }> {
  const actor = { type: "system", job: "notices" } as const;
  const taken = await execute(services, takeNotices, actor, { max: 50 });
  if (!taken.ok) throw new Error(taken.error.message);
  const total = { sent: 0, failed: 0 };
  for (const notice of taken.data) {
    let error: string | null = null;
    try {
      const to = notice.to_email === "team" ? options.teamEmail : notice.to_email.startsWith("profile:") ? await options.emailOf(notice.to_email.slice(8)) : notice.to_email;
      if (!to) throw new Error("No email address for this person");
      await options.sender.send(to, renderNotice(notice.kind, notice.data, options.site), notice.unique_key);
      total.sent++;
    } catch (e) {
      error = (e instanceof Error ? e.message : String(e)).slice(0, 500);
      total.failed++;
      services.log?.({ event: "notice_failed", notice: notice.id, kind: notice.kind, attempts: notice.attempts });
    }
    const saved = await execute(services, finishNotice, actor, { id: notice.id, attempts: notice.attempts, error });
    if (!saved.ok) throw new Error(saved.error.message);
  }
  return total;
}
