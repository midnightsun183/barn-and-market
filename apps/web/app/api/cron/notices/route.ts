import { cronRoute } from "@/lib/cron";
import { sendWaitingEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const GET = cronRoute("notices", sendWaitingEmail);
