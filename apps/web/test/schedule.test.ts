import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JOBS, runScheduled } from "../lib/schedule.ts";

const wrangler = JSON.parse(
  readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8")
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*/g, (_, text) => text ?? "")
    .replace(/,(\s*[}\]])/g, "$1"),
);

describe("wrangler.jsonc", () => {
  it("sets the live site address, so sign-in and email links don't fall back to localhost", () => {
    expect(wrangler.vars.SITE_URL).toMatch(/^https:\/\/[^/]+$/);
  });
});

describe("scheduled jobs", () => {
  it("has a job for every schedule in wrangler.jsonc, and a schedule for every job", () => {
    expect(wrangler.triggers.crons.sort()).toEqual(Object.keys(JOBS).sort());
  });

  it("calls the job's route, signed with the secret", async () => {
    const seen: Request[] = [];
    await runScheduled(async (request) => (seen.push(request), new Response("ok")), "* * * * *", "s3cret");
    const [request] = seen;
    expect(new URL(request!.url).pathname).toBe("/api/cron/notices");
    expect(request!.headers.get("authorization")).toBe("Bearer s3cret");
  });

  it("fails loudly when the route fails, so it shows in the logs", async () => {
    await expect(runScheduled(async () => new Response("database down", { status: 500 }), "20 8 * * *", "s")).rejects.toThrow(
      "/api/cron/nightly answered 500: database down",
    );
  });

  it("refuses an unknown schedule and a missing secret", async () => {
    const never = async () => new Response("ok");
    await expect(runScheduled(never, "0 0 * * *", "s")).rejects.toThrow("No job");
    await expect(runScheduled(never, "* * * * *", undefined)).rejects.toThrow("CRON_SECRET");
  });
});

describe("worker settings", () => {
  it("keeps version links off, since they would reach the live database", () => {
    expect(wrangler.preview_urls).toBe(false);
  });

  it("gives Hyperdrive a local-only database address, which the deploy step needs", () => {
    // Only this computer's `pnpm dev:local` database. A real address here would put a password in git.
    expect(new URL(wrangler.hyperdrive[0].localConnectionString).host).toBe("127.0.0.1:5433");
  });

  it("points the self-reference at this worker", () => {
    expect(wrangler.services[0].service).toBe(wrangler.name);
  });
});
