import { getSellerToEdit, KIND_LABEL } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SellerForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { db, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Edit your page", robots: { index: false } };

export default async function EditSeller({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ claimed?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const person = await requirePerson(`/sell/${id}`);
  const seller = await getSellerToEdit(db(), person.id, id);
  if (!seller) notFound();
  return (
    <FormPage title={seller.name} lead={<>{KIND_LABEL[seller.kind]} · <Link href={`/s/${seller.slug}`} className="link">See your page</Link></>}>
      {(await searchParams).claimed && <p role="status" className="mb-6 rounded-sm bg-mist p-4 text-[15px] leading-relaxed">This page is yours now. Check what we had on record, and choose who can see your address.</p>}
      <SellerForm seller={seller} />
    </FormPage>
  );
}
