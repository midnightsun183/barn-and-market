import { formatCents, formatDay, myReservations, statusLabel, todayEastern } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { SettingsPage } from "@/components/page";
import { DateMark, hours, StatusTag } from "@/components/pickup";
import { db, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Your reservations", robots: { index: false } };

type Row = Awaited<ReturnType<typeof myReservations>>[number];

export default async function Orders() {
  const person = await requirePerson("/orders");
  const today = todayEastern(new Date());
  const all = await myReservations(db(), person.id);
  const isUpcoming = (r: Row) => (r.status === "requested" || r.status === "confirmed") && r.pickup_on >= today;
  // Soonest first for what's coming; most recent first for the rest.
  const upcoming = all.filter(isUpcoming).reverse();
  const past = all.filter((r) => !isUpcoming(r));
  return (
    <SettingsPage title="Your reservations" lead={<p>Reserve from a farm, then pay them directly when you pick up.</p>}>
      {all.length === 0 ? (
        <div className="border-t border-line pt-8">
          <p className="leading-relaxed text-body">No reservations yet.</p>
          <Link href="/search" className="btn-dark mt-5">Find farms near you</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-12">
          {upcoming.length > 0 && <List title="Coming up" rows={upcoming} today={today} />}
          {past.length > 0 && <List title={upcoming.length > 0 ? "Earlier" : "Past"} rows={past} today={today} />}
        </div>
      )}
    </SettingsPage>
  );
}

function List({ title, rows, today }: { title: string; rows: Row[]; today: string }) {
  return (
    <section aria-label={title}>
      <h2 className="eyebrow mb-1">{title}</h2>
      <ul className="border-b border-line">
        {rows.map((r) => (
          <li key={r.id} className="relative flex items-center gap-4 border-t border-line py-5">
            <DateMark date={r.pickup_on} />
            <div className="min-w-0 flex-1">
              <Link href={`/orders/${r.id}`} className="disp text-[21px] break-words no-underline after:absolute after:inset-0 hover:text-clay">
                {r.name ?? "A farm that has left"}
              </Link>
              <p className="text-[15px] text-body">{formatDay(r.pickup_on)}, {hours(r)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <StatusTag status={r.status} label={statusLabel(r.status, r.pickup_on, today)} />
                <span className="text-sm tabular-nums text-muted">{formatCents(r.total_cents)}</span>
              </div>
            </div>
            <span aria-hidden="true" className="flex-none text-muted">&rarr;</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
