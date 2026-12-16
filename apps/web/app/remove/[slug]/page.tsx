import { getSeller } from "@bam/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RemovalForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Remove a page", robots: { index: false } };

export default async function Remove({ params }: { params: Promise<{ slug: string }> }) {
  const seller = await getSeller(db(), (await params).slug);
  if (!seller) notFound();
  return (
    <FormPage title={`Remove ${seller.name}`} lead="Once a farm's page is removed, we don't add it again. A person checks each request. You don't need an account.">
      <RemovalForm sellerId={seller.id} />
    </FormPage>
  );
}
