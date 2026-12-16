import { adminQueues } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DecideForm } from "@/components/forms";
import { db, getProfile, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
const when = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "never");

export default async function Admin() {
  const person = await requirePerson("/admin");
  if (!(await getProfile())?.isAdmin) notFound();
  const { claims, removals, failedNotices, jobs } = await adminQueues(db(), person.id);
  return (
    <div className="wrap flex flex-col gap-10 py-9 md:py-14">
      <h1 className="h2">Admin</h1>
      <section>
        <h2 className="disp text-2xl">Claims to check ({claims.length})</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {claims.map((c) => (
            <li key={c.id} className="rounded-md border border-line bg-card p-5">
              <Link href={`/s/${c.slug}`} className="link font-medium">{c.name}</Link>
              <p className="mt-1 text-sm text-muted">{when(c.created_at)} · {c.attempts} wrong codes{c.farmStatus === "claimed" && " · already claimed by someone else"}</p>
              <p className="my-3 whitespace-pre-line break-words text-[15px]">{c.evidence || "No note. They used up their code tries, or someone else claimed first."}</p>
              <DecideForm idName="claimId" id={c.id} />
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="disp text-2xl">Removal requests ({removals.length})</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {removals.map((r) => (
            <li key={r.id} className="rounded-md border border-line bg-card p-5">
              <Link href={`/s/${r.slug}`} className="link font-medium">{r.name}</Link>
              <p className="mt-1 break-words text-sm text-muted">{when(r.created_at)} · {r.requester_email}</p>
              <p className="my-3 whitespace-pre-line break-words text-[15px]">{r.reason || "No reason given."}</p>
              <DecideForm idName="requestId" id={r.id} />
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="disp text-2xl">Emails that could not be sent ({failedNotices.length})</h2>
        <ul className="mt-4 text-[15px]">{failedNotices.map((n) => <li key={n.id} className="border-t border-line py-2">{when(n.created_at)} · {n.kind} · {n.last_error}</li>)}</ul>
      </section>
      <section>
        <h2 className="disp text-2xl">Scheduled jobs</h2>
        <ul className="mt-4 text-[15px]">{jobs.map((j) => <li key={j.name} className="border-t border-line py-2">{j.name} · last finished {when(j.last_ok_at)}{j.last_error && ` · ${j.last_error}`}</li>)}</ul>
      </section>
    </div>
  );
}
