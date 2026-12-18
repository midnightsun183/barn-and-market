// Runs the whole site on this computer with no accounts and no Docker:
//
//   PGlite (real Postgres + PostGIS, saved in .local/db) on port 5433
//   a stand-in for Supabase sign-in on port 54321. The code is always 123456.
//   "Sign in with Google" goes to a pretend Google page that asks for any email.
//   Next.js on port 3000
//
//   --worker  builds the site for Cloudflare and runs it in Cloudflare's own runtime
//             (workerd) instead of Next.js. Slower to start; use it before deploying.
//             Visit /__scheduled?cron=*+*+*+*+* to run a scheduled job.
//
// Only for trying things out. None of this is part of the deployed site.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import pgClient from "pg";
import { createPglite } from "../../packages/db/src/testing.ts";

const root = fileURLToPath(new URL("../../", import.meta.url)); // fileURLToPath, because .pathname breaks on Windows
const data = join(root, ".local", "db");
if (process.argv.includes("--fresh")) await rm(data, { recursive: true, force: true });
await mkdir(data, { recursive: true });
const pg = await createPglite(data);
const DATABASE_URL = "postgres://postgres@127.0.0.1:5433/postgres?sslmode=disable";
const socket = new PGLiteSocketServer({ db: pg, port: 5433, host: "127.0.0.1", maxConnections: 200 });
await socket.start();
// Everything goes through the socket, which keeps one person's transaction apart from another's.
const sql = new pgClient.Pool({ connectionString: DATABASE_URL, max: 1 });

// --- sign-in stand-in ---
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const session = (user) => ({
  access_token: `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: user.id, email: user.email, exp: Math.floor(Date.now() / 1000) + 3600 })}.local`,
  token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: user.id, user,
});
const person = (row) => row && { id: row.id, email: row.email, aud: "authenticated", role: "authenticated", user_metadata: {}, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const byId = async (id) => person((await sql.query("select id, email from auth.users where id = $1", [id])).rows[0]);
const auth = createServer(async (req, res) => {
  const send = (status, body) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
  try {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    const url = new URL(req.url, "http://x");
    const path = url.pathname.replace("/auth/v1", "");
    // Pretend Google: pick an email, then come back to /auth/callback with a code, as Supabase does.
    if (path === "/authorize" || path === "/authorize/done") {
      const back = url.searchParams.get("redirect_to") ?? "";
      if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(back)) return send(400, { message: "redirect_to must be a local address" });
      if (path === "/authorize") {
        const attr = (s) => s.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);
        return res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(`<!doctype html><meta name="viewport" content="width=device-width">
<title>Pretend Google sign-in</title><body style="font-family:sans-serif;max-width:22rem;margin:3rem auto;padding:0 1rem">
<h1 style="font-size:1.2rem">Pretend Google sign-in</h1><p>Local only (pnpm dev:local). Real Google is never contacted.</p>
<form action="/auth/v1/authorize/done"><input type="hidden" name="redirect_to" value="${attr(back)}">
<label>Email<br><input name="email" type="email" required value="google-user@example.test" style="width:100%;padding:.4rem"></label>
<p><button>Continue</button> <a href="${attr(`${back}${back.includes("?") ? "&" : "?"}error=access_denied`)}">Cancel</a></p></form>`);
      }
      const email = (url.searchParams.get("email") ?? "").trim().toLowerCase();
      if (!email.includes("@")) return send(400, { message: "email required" });
      const { rows } = await sql.query("insert into auth.users (id, email) select gen_random_uuid(), $1 where not exists (select from auth.users where email = $1) returning id", [email]);
      const id = rows[0]?.id ?? (await sql.query("select id from auth.users where email = $1", [email])).rows[0].id;
      return res.writeHead(302, { location: `${back}${back.includes("?") ? "&" : "?"}code=${id}` }).end();
    }
    if (path === "/otp") {
      const email = body.email.toLowerCase();
      await sql.query("insert into auth.users (id, email) select gen_random_uuid(), $1 where not exists (select from auth.users where email = $1)", [email]);
      console.log(`\nSign-in code for ${email}: 123456\n`);
      return send(200, {});
    }
    if (path === "/verify") {
      const user = person((await sql.query("select id, email from auth.users where email = $1", [body.email.toLowerCase()])).rows[0]);
      return body.token === "123456" && user ? send(200, session(user)) : send(403, { code: "otp_expired", message: "Token has expired or is invalid" });
    }
    if (path === "/token") {
      // grant_type=refresh_token sends refresh_token; grant_type=pkce (Google's code) sends auth_code.
      const user = await byId(body.refresh_token ?? body.auth_code);
      return user ? send(200, session(user)) : send(400, { code: "refresh_token_not_found", message: "Not found" });
    }
    if (path === "/user") {
      const { sub } = JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1] ?? "e30", "base64url"));
      const user = sub && (await byId(sub));
      return user ? send(200, user) : send(403, { code: "user_not_found", message: "Not found" });
    }
    if (path.startsWith("/admin/users/")) {
      const id = path.split("/").at(-1);
      const user = await byId(id);
      if (!user) return send(404, { code: "user_not_found", message: "Not found" });
      if (req.method === "DELETE") await sql.query("delete from auth.users where id = $1", [id]);
      return send(200, user);
    }
    return send(path === "/logout" ? 204 : 404, {});
  } catch (error) {
    console.error(error);
    send(500, { message: String(error) });
  }
});
await new Promise((done) => auth.listen(54321, "127.0.0.1", done));

const env = {
  ...process.env, DATABASE_URL, SITE_ENV: "development", DATABASE_POOL: "1", APP_SECRET: "local-only", CRON_SECRET: "local-only", TEAM_EMAIL: "team@example.test",
  SITE_URL: process.env.SITE_URL ?? "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local", SUPABASE_SECRET_KEY: "local",
  GOOGLE_SIGN_IN: "1",
  // Never send real email from a local run, even if apps/web/.env.local has a key: emails print here instead.
  RESEND_API_KEY: "",
};
const run = (args, cwd = root) => spawn(process.execPath, args, { cwd, env, stdio: "inherit" });
if ((await sql.query("select 1 from seller_accounts limit 1")).rows.length === 0) {
  await new Promise((done) => run(["tooling/local/sample.ts"]).on("exit", done));
}
console.log("\nSite: http://localhost:3000\nSign in with any email. The code is 123456.\nTo open /admin, run: pnpm dev:local --admin=you@example.test\n");
const admin = process.argv.find((a) => a.startsWith("--admin="))?.slice(8);
if (admin) {
  await sql.query("insert into auth.users (id, email) select gen_random_uuid(), $1 where not exists (select from auth.users where email = $1)", [admin]);
  await sql.query("insert into profiles (id) select id from auth.users where email = $1 on conflict do nothing", [admin]);
  await sql.query("insert into admins (profile_id) select id from auth.users where email = $1 on conflict do nothing", [admin]);
}
const webFolder = join(root, "apps", "web");
await new Promise((done) => run(["copy-map-worker.mjs"], webFolder).on("exit", done));
// Started directly, not through pnpm, so that stopping this stops it too.
let web;
if (process.argv.includes("--worker")) {
  if (process.platform === "win32") console.warn("Building for Cloudflare isn't fully supported on Windows. If it fails, use WSL.");
  const built = await new Promise((done) => run(["node_modules/@opennextjs/cloudflare/dist/cli/index.js", "build"], webFolder).on("exit", done));
  if (built !== 0) process.exit(1);
  const vars = Object.entries(env).filter(([k]) => /^(APP_SECRET|CRON_SECRET|TEAM_EMAIL|SITE_URL|SITE_ENV|SUPABASE_SECRET_KEY|NEXT_PUBLIC_\w+)$/.test(k)).flatMap(([k, v]) => ["--var", `${k}:${v}`]);
  // The database address comes from "localConnectionString" in wrangler.jsonc.
  web = spawn(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "dev", "--port", "3000", "--test-scheduled", ...vars], { cwd: webFolder, stdio: "inherit", env });
} else {
  web = run(["node_modules/next/dist/bin/next", process.argv.includes("--built") ? "start" : "dev"], webFolder);
}
const stop = async () => {
  web.kill();
  auth.close();
  await sql.end().catch(() => {});
  await socket.stop().catch(() => {});
  await pg.close().catch(() => {});
  process.exit(0);
};
web.on("exit", stop);
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
