import "server-only";
import { execute, recordJob, sendNotices, type EmailSender } from "@bam/domain";
import { services, supabaseAdmin } from "./server.ts";
import { SITE_NAME, SITE_URL } from "./site.ts";

const resend = (key: string): EmailSender => ({
  async send(to, email, idempotencyKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: email.subject, text: email.text, reply_to: email.replyTo }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Resend answered ${response.status}`);
  },
});
const printed: EmailSender = {
  async send(to, email) {
    // Only on this computer. Elsewhere a missing key must fail loudly, and claim codes must never reach a log.
    if (process.env.SITE_ENV !== "development") throw new Error("RESEND_API_KEY is missing");
    console.log(`\n--- email to ${to}\n${email.subject}\n\n${email.text}\n---\n`);
  },
};

/** A job that records when it started and how it ended, so a silent stop shows up. */
export async function runJob<T>(job: string, work: () => Promise<T>): Promise<T> {
  const note = (phase: "started" | "ok" | "failed", error?: string) => execute(services(), recordJob, { type: "system", job }, { job, phase, error });
  await note("started");
  try {
    const result = await work();
    await note("ok");
    return result;
  } catch (error) {
    await note("failed", (error instanceof Error ? error.message : String(error)).slice(0, 500));
    throw error;
  }
}

export const sendWaitingEmail = () =>
  sendNotices(services(), {
    sender: process.env.RESEND_API_KEY ? resend(process.env.RESEND_API_KEY) : printed,
    site: { name: SITE_NAME, url: SITE_URL },
    teamEmail: process.env.TEAM_EMAIL ?? "",
    async emailOf(id) {
      const { data, error } = await supabaseAdmin().auth.admin.getUserById(id);
      if (error && error.status !== 404) throw new Error(`Couldn't look up an email address (${error.status})`);
      return data.user?.email ?? null;
    },
  });
