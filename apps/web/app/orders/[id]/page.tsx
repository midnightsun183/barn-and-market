import { formatCents, formatDay, getReservation, isOpen, statusLabel, todayEastern, unitLabel } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CancelReservationForm, ConfirmDialog } from "@/components/forms";
import { Notice } from "@/components/notice";
import { SettingsPage } from "@/components/page";
import { hours, StatusTag } from "@/components/pickup";
import { isId } from "@/lib/seller-page";
import { db, requirePerson } from "@/lib/server";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Your reservation", robots: { index: false } };

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; cancelled?: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const person = await requirePerson(`/orders/${id}`);
  const r = await getReservation(db(), person.id, id);
  if (!r) notFound();
  const query = await searchParams;
  const farm = r.name ?? "The farm";
  const today = todayEastern(new Date());
  const upcoming = r.pickup_on >= today;
  return (
    <SettingsPage
      back={{ href: "/orders", label: "Your reservations" }}
      title={r.slug ? <Link href={`/s/${r.slug}`} className="no-underline hover:text-clay">{farm}</Link> : farm}
      lead={<StatusTag status={r.status} label={statusLabel(r.status, r.pickup_on, today)} />}
    >
      {query.new && r.status === "requested" && <Notice>Reserved. {farm} will confirm by email.</Notice>}
      {query.cancelled && r.status === "cancelled" && <Notice>Cancelled. {farm} has been told.</Notice>}

      <dl className="border-b border-line">
        <Row term="When">{formatDay(r.pickup_on)}, {hours(r)}</Row>
        <Row term="Where">
          <span className="break-words">{r.where_note}</span>
          {r.address ? (
            <>
              <span className="mt-1 block font-medium">{r.address}</span>
              <a className="link inline-block py-2" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.address)}`} rel="noopener noreferrer">Get directions</a>
            </>
          ) : r.town ? (
            <span className="mt-1 block text-body">{r.town}, {r.state}.{" "}
              {r.at_farm && r.status === "requested" && `${farm} will share the address when they confirm.`}
            </span>
          ) : null}
        </Row>
        <Row term="What you reserved">
          <ul>
            {r.items.map((i) => (
              <li key={i.product_id} className="flex justify-between gap-4 py-0.5">
                <span><span className="tabular-nums">{i.quantity}</span> × {i.name} <span className="text-muted">· {unitLabel(i.unit)}</span></span>
                <span className="flex-none tabular-nums text-body">{formatCents(i.price_cents * i.quantity)}</span>
              </li>
            ))}
            <li className="mt-2 flex justify-between gap-4 border-t border-line pt-2 font-medium">
              <span>Total</span><span className="tabular-nums">{formatCents(r.total_cents)}</span>
            </li>
          </ul>
        </Row>
        {r.paymentNote !== null && <Row term="How to pay">{r.paymentNote || "Ask the farm at pickup."}</Row>}
        {r.note && <Row term="Your note"><span className="whitespace-pre-line">{r.note}</span></Row>}
      </dl>

      <p className="mt-6 text-sm leading-relaxed text-muted">You pay {farm} directly at pickup. {SITE_NAME} doesn&rsquo;t handle this payment.</p>

      {isOpen(r.status) && upcoming && (
        <div className="mt-8">
          <ConfirmDialog trigger="Cancel reservation" title="Cancel this reservation?">
            <p className="mb-5 leading-relaxed text-body">{farm} gets an email, and the items go back on their page for someone else.</p>
            <CancelReservationForm orderId={r.id} />
          </ConfirmDialog>
        </div>
      )}
      {r.status === "declined" && r.slug && (
        <Link href={`/s/${r.slug}`} className="btn-line mt-8">See what else {farm} has</Link>
      )}
    </SettingsPage>
  );
}

const Row = ({ term, children }: { term: string; children: ReactNode }) => (
  <div className="grid gap-1 border-t border-line py-4 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
    <dt className="text-[15px] text-muted">{term}</dt>
    <dd className="text-[16px] leading-relaxed">{children}</dd>
  </div>
);
