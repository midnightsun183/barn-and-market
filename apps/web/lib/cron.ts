import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { runJob } from "./email.ts";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** A scheduled route. Only worker.ts, which knows CRON_SECRET, can start it. */
export const cronRoute = (job: string, work: () => Promise<unknown>) => async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
    return new Response("Not allowed", { status: 401 });
  }
  return Response.json({ ok: true, result: await runJob(job, work) });
};
