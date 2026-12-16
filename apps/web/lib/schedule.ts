// The scheduled jobs. worker.ts runs them; wrangler.jsonc ("triggers") says when.
// A test checks that the two lists match.
//
//   "* * * * *"   every minute    /api/cron/notices  send waiting email
//   "20 8 * * *"  08:20 UTC daily /api/cron/nightly  clean up, finish account deletions
//
// A job is an ordinary request to the site, signed with CRON_SECRET, so it runs through
// the same code and checks as everything else. A failure throws, so it shows in the
// worker's logs, and /api/health reports a job that has stopped.

export const JOBS: Record<string, string> = {
  "* * * * *": "/api/cron/notices",
  "20 8 * * *": "/api/cron/nightly",
};

type Handler = (request: Request) => Promise<Response>;

export async function runScheduled(handle: Handler, cron: string, secret: string | undefined): Promise<void> {
  const path = JOBS[cron];
  if (!path) throw new Error(`No job for the schedule "${cron}". Add it to JOBS in lib/schedule.ts.`);
  if (!secret) throw new Error("CRON_SECRET is not set, so scheduled jobs can't run.");
  const response = await handle(new Request(`https://scheduled.invalid${path}`, { headers: { authorization: `Bearer ${secret}` } }));
  if (!response.ok) throw new Error(`${path} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
}
