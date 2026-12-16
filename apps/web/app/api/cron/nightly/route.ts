import { cleanUp, execute, finishAuthDeletion } from "@bam/domain";
import { cronRoute } from "@/lib/cron";
import { services, supabaseAdmin } from "@/lib/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = cronRoute("nightly", async () => {
  const actor = { type: "system", job: "nightly" } as const;
  const waiting = await execute(services(), cleanUp, actor, {});
  if (!waiting.ok) throw new Error(waiting.error.message);
  let failed = 0;
  for (const { user_id } of waiting.data) {
    const { error } = await supabaseAdmin().auth.admin.deleteUser(user_id);
    if (error && error.status !== 404) failed++;
    else await execute(services(), finishAuthDeletion, actor, { userId: user_id });
  }
  if (failed > 0) throw new Error(`${failed} accounts could not be deleted`);
  return { deleted: waiting.data.length };
});
