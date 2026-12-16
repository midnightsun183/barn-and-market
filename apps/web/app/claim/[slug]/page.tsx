import { getSeller } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimForm, ReviewForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { db, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Claim your farm", robots: { index: false } };

export default async function ClaimOne({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ review?: string }> }) {
  const seller = await getSeller(db(), (await params).slug);
  if (!seller) notFound();
  if (seller.claimed) {
    return (
      <FormPage title="Already claimed">
        <p className="leading-relaxed">Someone already manages the page for {seller.name}. If that's a mistake, <Link href="/contact" className="link">please tell us</Link>.</p>
      </FormPage>
    );
  }
  await requirePerson(`/claim/${seller.slug}`);
  return (
    <FormPage title={`Claim ${seller.name}`} lead={`${seller.town}, ${seller.state}`}>
      {(await searchParams).review ? <ReviewForm sellerId={seller.id} /> : <ClaimForm sellerId={seller.id} farm={seller.name} />}
    </FormPage>
  );
}
