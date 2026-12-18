import { addDays, formatDay, newReservationCounts, sellerPickupDates, sellerProducts, todayEastern } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { PickupDateForm } from "@/components/forms";
import { Notice } from "@/components/notice";
import { Section, SettingsPage } from "@/components/page";
import { DateMark, hours } from "@/components/pickup";
import { SellerTabs } from "@/components/seller-tabs";
import { loadSeller } from "@/lib/seller-page";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Pickups & reservations", robots: { index: false } };

export default async function Pickups({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ removed?: string }> }) {
  const { id } = await params;
  const { person, seller } = await loadSeller(id, `/sell/${id}/pickups`);
  const today = todayEastern(new Date());
  const [pickups, products, waiting] = await Promise.all([
    sellerPickupDates(db(), person.id, id, today), sellerProducts(db(), person.id, id), newReservationCounts(db(), person.id),
  ]);
  return (
    <SettingsPage back={{ href: "/sell", label: "Your pages" }} title={seller.name}>
      <SellerTabs sellerId={id} current="pickups" waiting={waiting[id]} />
      <div className="pt-6">{(await searchParams).removed && <Notice>That pickup time is removed.</Notice>}</div>
      <Section title="Coming up" lead="Each pickup time has its own quantities and its own list of reservations.">
        {pickups.length === 0 ? (
          <p className="text-[15px] leading-relaxed text-body">No pickup times yet. Add one below so shoppers can reserve.</p>
        ) : (
          <ul className="border-b border-line">
            {pickups.map((p) => (
              <li key={p.id} className="relative flex items-center gap-4 border-t border-line py-4">
                <DateMark date={p.pickup_on} />
                <div className="min-w-0 flex-1">
                  <Link href={`/sell/${id}/pickups/${p.id}`} className="font-medium no-underline after:absolute after:inset-0 hover:text-clay">
                    {formatDay(p.pickup_on)}
                  </Link>
                  <p className="text-[15px] text-body">{hours(p)} · <span className="break-words">{p.where_note}</span></p>
                  <p className="mt-1 text-sm text-muted">
                    {p.waiting > 0 ? <strong className="font-medium text-ink">{p.waiting} waiting for you</strong> : "None waiting"} · {p.confirmed} confirmed
                  </p>
                </div>
                <span aria-hidden="true" className="flex-none text-muted">&rarr;</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="add" title="Add a pickup time" lead="A day and a window when shoppers collect what they reserved.">
        {products.length === 0 && (
          <p className="rounded-sm bg-sand px-4 py-3 text-[15px] leading-relaxed">
            <Link href={`/sell/${id}/products`} className="link font-medium">Add your products first</Link>, so there&rsquo;s something to reserve.
          </p>
        )}
        <PickupDateForm sellerId={id} today={today} lastDay={addDays(today, 90)} hidesAddress={seller.visibility === "on_acceptance"} />
      </Section>
    </SettingsPage>
  );
}
