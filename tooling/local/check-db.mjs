// Checks that DATABASE_URL can sign in, without printing the password.
// Run from the repo root: node --env-file=apps/web/.env.local tooling/local/check-db.mjs
import pg from "pg";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is empty. Run with --env-file=apps/web/.env.local");
  process.exit(1);
}
const url = new URL(raw);
console.log(`Signing in as "${decodeURIComponent(url.username)}" at ${url.hostname}:${url.port || 5432}`);
if (url.password !== encodeURIComponent(decodeURIComponent(url.password))) {
  console.log("Note: the password has characters that must be percent-encoded. Letters and numbers only is simplest.");
}
const client = new pg.Client({ connectionString: raw, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  const { rows } = await client.query("select current_user as who, version() as version");
  console.log(`OK: signed in as ${rows[0].who}.`);
} catch (error) {
  console.error(`FAILED (${error.code ?? "no code"}): ${error.message}`);
  if (error.code === "28P01") console.error("Wrong password, or the login was never given a password (README step 2).");
  if (error.code === "28000") console.error("This user isn't allowed to sign in. Run README step 2 (alter role ... with login ...).");
  if (["ENOTFOUND", "ENETUNREACH", "EHOSTUNREACH", "ETIMEDOUT"].includes(error.code)) console.error("Can't reach this address from here. Try the Session pooler string (README step 3).");
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
