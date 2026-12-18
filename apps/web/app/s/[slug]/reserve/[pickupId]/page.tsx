import { formatDay, getReserveForm, todayEastern } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReserveForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { DateMark, hours } from "@/components/pickup";
import { isId } from "@/lib/seller-page";
import { db, getProfile, requirePerson } from "@/lib/server";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Reserve", robots: { index: false } };

export default async function Reserve({ params }: { params: Promise<{ slug: string; pickupId: string }> }) {
  const { slug, pickupId } = await params;
  if (!isId(pickupId)) notFound();
  const person = await requirePerson(`/s/${slug}/reserve/${pickupId}`);
  const form = await getReserveForm(db(), person.id, slug, pickupId, todayEastern(new Date()));
  if (!form || !form.claimed) notFound();
  const back = <Link href={`/s/${form.slug}`} className="btn-line">Back to {form.name}</Link>;
  if (form.closed) return <FormPage title="This pickup time has closed." lead={`${form.name} may have another one coming up.`}>{back}</FormPage>;
  if (form.products.length === 0) return <FormPage title="Everything's reserved" lead={`Nothing is left for this pickup time. ${form.name} may have more on another day.`}>{back}</FormPage>;
  const profile = await getProfile();
  return (
    <FormPage title={`Reserve from ${form.name}`}>
      <div className="-mt-2 mb-8 flex items-center gap-4 border-y border-line py-4">
        <DateMark date={form.pickup_on} />
        <div className="min-w-0 text-[15px] leading-relaxed">
          <p className="font-medium">{formatDay(form.pickup_on)}, {hours(form)}</p>
          <p className="break-words text-body">{form.where_note}, {form.town}, {form.state}</p>
          {form.at_farm && <p className="text-sm text-muted">The exact address comes when they confirm.</p>}
        </div>
      </div>
      <ReserveForm
        orderId={crypto.randomUUID()}
        pickupDateId={form.id}
        products={form.products}
        name={profile?.display_name ?? ""}
        payLine={`You pay ${form.name} directly at pickup. ${SITE_NAME} doesn't handle this payment.`}
      />
    </FormPage>
  );
}
