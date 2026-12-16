// The Cloudflare worker: the Next.js site, plus the scheduled jobs in lib/schedule.ts.
// .open-next/worker.js is made by `opennextjs-cloudflare build`, so before a build it
// doesn't exist and after one it does. Only an ignore comment is right both times.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import site from "./.open-next/worker.js";
import { runScheduled } from "./lib/schedule.ts";

interface Env {
  CRON_SECRET?: string;
}
interface Context {
  waitUntil(work: Promise<unknown>): void;
}
const next = site as { fetch(request: Request, env: Env, ctx: Context): Promise<Response> };

const worker = {
  fetch: (request: Request, env: Env, ctx: Context) => next.fetch(request, env, ctx),
  scheduled: (controller: { cron: string }, env: Env, ctx: Context) =>
    runScheduled((request) => next.fetch(request, env, ctx), controller.cron, env.CRON_SECRET),
};

export default worker;
