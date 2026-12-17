import "server-only";
import { createHmac } from "node:crypto";
import { createDatabase, type Database } from "@bam/db";
import { ensureProfile, execute, getMe, type CommandOf, type Person, type Result, type Services } from "@bam/domain";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing setting ${name}. See .env.example.`);
  return value;
}

export const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
const globals = globalThis as { bamDb?: Database };
/**
 * Where the database connection comes from:
 *
 *   Cloudflare:  request --> its own pool (closed after each use) --> Hyperdrive --> Supabase
 *                Hyperdrive keeps the real connections open. A Worker can't reuse a
 *                connection opened by an earlier request, so pools never outlive one.
 *   Elsewhere:   every request --> one shared pool --> DATABASE_URL
 */
const requestPools = new WeakMap<object, Database>();
function workerDatabase(): Database {
  const { env, ctx } = getCloudflareContext() as unknown as { env: { HYPERDRIVE?: { connectionString: string } }; ctx: object };
  if (!env.HYPERDRIVE) throw new Error("The HYPERDRIVE binding is missing. See wrangler.jsonc.");
  let database = requestPools.get(ctx);
  if (!database) requestPools.set(ctx, (database = createDatabase(env.HYPERDRIVE.connectionString, 3, { maxUses: 1 })));
  return database;
}
export const db = (): Database =>
  onWorkers ? workerDatabase() : (globals.bamDb ??= createDatabase(need("DATABASE_URL"), Number(process.env.DATABASE_POOL ?? 5)));
export const services = (): Services => ({ db: db(), secret: need("APP_SECRET"), log: (entry) => console.log(JSON.stringify(entry)) });

export async function supabase() {
  const jar = await cookies();
  return createServerClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(all) {
        try {
          for (const { name, value, options } of all) jar.set(name, value, options);
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
/** Full control of sign-in accounts. Only for deleting an account and finding where to email someone. */
export const supabaseAdmin = () =>
  createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });

/** Who is asking. Checked with Supabase, never read from the cookie alone. */
export const getPerson = cache(async (): Promise<Person | null> => {
  if (!(await cookies()).getAll().some((c) => c.name.startsWith("sb-"))) return null;
  const { data } = await (await supabase()).auth.getUser();
  return data.user?.email ? { type: "person", id: data.user.id, email: data.user.email } : null;
});
export const getProfile = cache(async () => {
  const person = await getPerson();
  return person ? getMe(db(), person.id) : null;
});
export async function requirePerson(next: string): Promise<Person> {
  const person = await getPerson();
  if (!person || !(await getProfile())) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return person;
}

/** Run a command as whoever is signed in. */
export async function run<T>(command: CommandOf<T>, input: unknown): Promise<Result<T>> {
  return execute(services(), command, (await getPerson()) ?? { type: "anonymous" }, input);
}

/** After a sign-in: make sure there's a profile, then send the person on. */
export async function finishSignIn(next: string): Promise<never> {
  const client = await supabase();
  const { data } = await client.auth.getUser(); // not getPerson(): this request's cookies just changed
  const result = data.user?.email
    ? await execute(services(), ensureProfile, { type: "person", id: data.user.id, email: data.user.email }, { displayName: String(data.user.user_metadata.full_name ?? "").slice(0, 80) })
    : null;
  if (!result?.ok) {
    console.error(JSON.stringify({ event: "sign_in_finish_failed", user: Boolean(data.user), email: Boolean(data.user?.email), code: result?.error.code }));
    await client.auth.signOut({ scope: "local" });
    redirect("/sign-in?error=1");
  }
  redirect(result.data.primary_role ? next : `/welcome?next=${encodeURIComponent(next)}`);
}

/** Identifies a visitor for limits without storing their IP address. */
export async function clientKey(): Promise<string> {
  const h = await headers();
  // Cloudflare sets cf-connecting-ip itself, so a visitor can't fake it. The others are for local runs.
  const ip = h.get("cf-connecting-ip") ?? (onWorkers ? null : (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0])) ?? "unknown";
  return createHmac("sha256", need("APP_SECRET")).update(ip.trim()).digest("hex").slice(0, 32);
}
