import { formatCents, formatDay, newReservationCounts, sellerPickupDate, STATUS_LABEL, unitLabel, type OrderStatus } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { RemovePickupForm, ReservationAction, StockForm } from "@/components/forms";
import { Notice } from "@/components/notice";
import { Section, SettingsPage } from "@/components/page";
import { hours, StatusTag } from "@/components/pickup";
import { PrintTrigger } from "@/components/print";
import { SellerTabs } from "@/components/seller-tabs";
import { loadSeller } from "@/lib/seller-page";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Pickup time", robots: { index: false } };

type Page = NonNullable<Awaited<ReturnType<typeof sellerPickupDate>>>;
type Reservation = Page["reservations"][number];

const madeAt = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(new Date(d));

export default async function PickupTime({ params, searchParams }: { params: Promise<{ id: string; pickupId: string }>; searchParams: Promise<{ added?: string }> }) {
  const { id, pickupId } = await params;
  const { person, seller } = await loadSeller(id, `/sell/${id}/pickups/${pickupId}`, pickupId);
  const [page, waiting] = await Promise.all([sellerPickupDate(db(), person.id, id, pickupId), newReservationCounts(db(), person.id)]);
  if (!page) notFound();
  const { pickup, stock, reservations, pack } = page;
  const by = (statuses: OrderStatus[]) => reservations.filter((r) => statuses.includes(r.status));
  const open = by(["requested"]), confirmed = by(["confirmed"]), done = by(["picked_up", "declined", "cancelled"]);
  const ids = { sellerId: id, pickupDateId: pickupId };
  return (
    <SettingsPage
      back={{ href: `/sell/${id}/pickups`, label: `${seller.name}: pickups` }}
      title={formatDay(pickup.pickup_on)}
      lead={<p><span className="hidden print:inline">{seller.name} · </span>{hours(pickup)} · {pickup.where_note}{!pickup.at_farm && <span className="text-muted"> (not at your address)</span>}</p>}
    >
      <SellerTabs sellerId={id} current="pickups" waiting={waiting[id]} />
      <div className="pt-6">{(await searchParams).added && <Notice>Pickup time added. Now set how many of each are available, below.</Notice>}</div>

      <Section id="reservations" className="print:hidden" title="Reservations" lead={reservations.length === 0 ? "None yet. We email you when someone reserves." : "Confirm to share your pickup details. The shopper gets an email each time you answer."}>
        {reservations.length > 0 && (
          <div className="flex flex-col gap-8">
            {open.length > 0 && (
              <Group title="Waiting for you" count={open.length}>
                {open.map((r) => (
                  <Card key={r.id} r={r}>
                    <ReservationAction {...ids} orderId={r.id} to="confirmed" label="Confirm" look="dark" />
                    <ReservationAction {...ids} orderId={r.id} to="declined" label="Decline" look="line"
                      ask={{ title: `Decline ${r.shopper_name}'s reservation?`, body: "They get an email saying you can't fill it, and the items go back on your page." }} />
                  </Card>
                ))}
              </Group>
            )}
            {confirmed.length > 0 && (
              <Group title="Confirmed" count={confirmed.length}>
                {confirmed.map((r) => (
                  <Card key={r.id} r={r}>
                    <ReservationAction {...ids} orderId={r.id} to="picked_up" label="Picked up" look="dark" />
                    <ReservationAction {...ids} orderId={r.id} to="cancelled" label="Cancel" look="line"
                      ask={{ title: `Cancel ${r.shopper_name}'s reservation?`, body: "For a no-show, or something you can't fill after all. They get an email, and the items go back on your page." }} />
                  </Card>
                ))}
              </Group>
            )}
            {done.length > 0 && (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-[15px] text-muted hover:text-ink">
                  <span aria-hidden="true" className="transition-transform group-open:rotate-90">&rsaquo;</span>
                  Done ({done.length}): picked up, declined or cancelled
                </summary>
                <ul className="mt-2 border-b border-line">{done.map((r) => <Card key={r.id} r={r} />)}</ul>
              </details>
            )}
          </div>
        )}
      </Section>

        <Section id="available" className="print:hidden" title="What's available" lead="How many more people can reserve. Reservations lower this for you; a decline or cancel puts it back.">
          {stock.length === 0 ? (
            <p className="text-[15px] leading-relaxed text-body"><Link href={`/sell/${id}/products`} className="link">Add products</Link> to set quantities.</p>
          ) : (
            <StockForm {...ids} rows={stock} />
          )}
        </Section>

      <Section id="pack" title="Pick and pack" lead="Everything still to hand over: waiting and confirmed reservations. Print it for the stand.">
        {pack.length === 0 ? (
          <p className="text-[15px] leading-relaxed text-body">Nothing to pack yet.</p>
        ) : (
          <>
            <table className="w-full border-collapse text-[15px]">
              <caption className="sr-only">Totals to pack</caption>
              <thead><tr className="text-left text-sm text-muted"><th scope="col" className="pb-2 font-normal">Item</th><th scope="col" className="pb-2 text-right font-normal">Quantity</th></tr></thead>
              <tbody>
                {pack.map((l) => (
                  <tr key={`${l.name}:${l.unit}`} className="border-t border-line">
                    <td className="py-2.5">{l.name} <span className="text-muted">· {unitLabel(l.unit)}</span></td>
                    <td className="py-2.5 text-right font-medium tabular-nums">{l.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {confirmed.length > 0 && (
              <div>
                <h3 className="eyebrow mb-2">Confirmed, by name</h3>
                <ul className="border-b border-line text-[15px]">
                  {confirmed.map((r) => (
                    <li key={r.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line py-2.5 break-inside-avoid">
                      <span className="font-medium">{r.shopper_name}</span>
                      <span className="text-body">{r.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <PrintTrigger />
          </>
        )}
      </Section>

      <Section id="remove" className="print:hidden" title="Remove this pickup time" lead="Takes it off your page. Cancel or finish its reservations first.">
        <RemovePickupForm {...ids} />
      </Section>
    </SettingsPage>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="eyebrow mb-1">{title} · {count}</h3>
      <ul className="border-b border-line">{children}</ul>
    </section>
  );
}

function Card({ r, children }: { r: Reservation; children?: ReactNode }) {
  return (
    <li className="grid gap-4 border-t border-line py-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h4 className="disp text-[21px] break-words">{r.shopper_name}</h4>
          {!children && <StatusTag status={r.status} label={STATUS_LABEL[r.status]} />}
        </div>
        <ul className="mt-2 text-[15px] leading-relaxed text-body">
          {r.items.map((i) => <li key={i.product_id}><span className="tabular-nums">{i.quantity}</span> × {i.name} <span className="text-muted">· {unitLabel(i.unit)}</span></li>)}
        </ul>
        {r.note && <p className="mt-2 border-l-2 border-line-deep pl-3 text-[15px] leading-relaxed whitespace-pre-line text-body">{r.note}</p>}
        <p className="mt-2 text-sm text-muted"><span className="tabular-nums">{formatCents(r.total_cents)}</span> at pickup · reserved {madeAt(r.created_at)}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2.5 md:w-36 md:flex-col md:items-stretch [&>*]:max-md:flex-1 md:[&_button]:w-full">{children}</div>}
    </li>
  );
}
