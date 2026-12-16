import { execute, findLateJobs } from "@bam/domain";
import { services } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Point an uptime monitor here. It fails if the database or the email job has stopped. */
export async function GET() {
  try {
    const late = await execute(services(), findLateJobs, { type: "system", job: "health" }, { expected: { notices: 15, nightly: 60 * 26 } });
    if (!late.ok) return Response.json({ ok: false, database: false }, { status: 503 });
    return Response.json({ ok: late.data.length === 0, database: true, lateJobs: late.data }, { status: late.data.length === 0 ? 200 : 503 });
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false, database: false }, { status: 503 });
  }
}
