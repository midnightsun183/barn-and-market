// Every change to the database goes through a command.
//
//   input --> 1 check input (Zod)
//         --> one transaction as app_writer:
//               2 check who is asking (allow)
//               3 check the rule and make the change (run)
//               4 admin actions: write the audit log
//         --> { ok: true, data } or { ok: false, error }
//
// A throw undoes everything. When a refusal must still be remembered, such as
// counting a wrong code, run() returns refuse(error) and the change is kept.
import { write, type Database, type Tx } from "@bam/db";
import type { z } from "zod";
import { DatabaseUnavailableError, DomainError, InvalidInputError, isDatabaseUnavailable, NotAuthorizedError, SessionExpiredError } from "./errors.ts";

export type Actor = { type: "anonymous" } | { type: "person"; id: string; email: string } | { type: "system"; job: string };
export type Person = Extract<Actor, { type: "person" }>;

export interface Services {
  db: Database;
  now?: () => Date;
  /** Stable, secret text mixed into stored code hashes. */
  secret: string;
  log?: (entry: Record<string, unknown>) => void;
}
export interface Context {
  trx: Tx;
  now: Date;
  secret: string;
  actor: Actor;
}

export type Allow<I> = "anyone" | "signed-in" | "admin" | "system" | { memberOf: (input: I) => string; role?: "owner" };

const REFUSED = Symbol("refused");
export interface Refusal {
  [REFUSED]: DomainError;
}
export const refuse = (error: DomainError): Refusal => ({ [REFUSED]: error });

export interface ErrorResult {
  code: string;
  message: string;
  fields?: Record<string, string>;
}
export type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorResult };

export interface Command<S extends z.ZodType = z.ZodType, T = unknown> {
  name: string;
  input: S;
  allow: Allow<z.output<S>>;
  run(ctx: Context, input: z.output<S>): Promise<T | Refusal>;
}

/** Any command that returns T. Its input is still checked by execute(). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CommandOf<T> = Command<any, T>;

export function defineCommand<S extends z.ZodType, T>(command: Command<S, T>): Command<S, T> {
  return command;
}

/** For commands that already require a signed-in person. */
export function person(ctx: Context): Person {
  if (ctx.actor.type !== "person") throw new SessionExpiredError();
  return ctx.actor;
}

async function checkAllowed<I>(ctx: Context, allow: Allow<I>, input: I): Promise<void> {
  if (allow === "anyone") return;
  if (allow === "system") {
    if (ctx.actor.type !== "system") throw new NotAuthorizedError();
    return;
  }
  const { id } = person(ctx);
  const profile = await ctx.trx.selectFrom("profiles").select("deleted_at").where("id", "=", id).executeTakeFirst();
  if (profile?.deleted_at) throw new SessionExpiredError();
  if (allow === "signed-in") return;
  if (allow === "admin") {
    const admin = await ctx.trx.selectFrom("admins").select("profile_id").where("profile_id", "=", id).executeTakeFirst();
    if (!admin) throw new NotAuthorizedError();
    return;
  }
  const member = await ctx.trx
    .selectFrom("memberships")
    .select("role")
    .where("profile_id", "=", id)
    .where("seller_account_id", "=", allow.memberOf(input))
    .executeTakeFirst();
  if (!member || (allow.role && member.role !== allow.role)) throw new NotAuthorizedError();
}

export async function execute<S extends z.ZodType, T>(services: Services, command: Command<S, T>, actor: Actor, raw: unknown): Promise<Result<T>> {
  const log = (outcome: string) =>
    services.log?.({ command: command.name, actor: actor.type === "person" ? actor.id : actor.type, outcome });
  const failed = (error: DomainError): Result<T> => {
    log(error.code);
    return { ok: false, error: { code: error.code, message: error.message, fields: error.fields } };
  };

  const parsed = command.input.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
    return failed(new InvalidInputError(fields));
  }

  try {
    const out = await write(services.db, actor.type === "person" ? actor.id : null, async (trx) => {
      const ctx: Context = { trx, actor, secret: services.secret, now: services.now?.() ?? new Date() };
      await checkAllowed(ctx, command.allow, parsed.data);
      const result = await command.run(ctx, parsed.data);
      if (command.allow === "admin") {
        await trx
          .insertInto("audit_log")
          .values({ actor_id: person(ctx).id, action: command.name, details: JSON.stringify(parsed.data) })
          .execute();
      }
      return result;
    });
    if (typeof out === "object" && out !== null && REFUSED in out) return failed(out[REFUSED]);
    log("ok");
    return { ok: true, data: out as T };
  } catch (error) {
    if (error instanceof DomainError) return failed(error);
    if (isDatabaseUnavailable(error)) return failed(new DatabaseUnavailableError());
    log("unexpected_error");
    throw error;
  }
}
