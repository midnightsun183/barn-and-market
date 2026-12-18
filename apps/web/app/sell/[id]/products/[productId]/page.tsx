import { sellerProduct } from "@bam/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchiveProductForm, ProductForm } from "@/components/forms";
import { Section, SettingsPage } from "@/components/page";
import { loadSeller } from "@/lib/seller-page";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Edit product", robots: { index: false } };

export default async function EditProduct({ params }: { params: Promise<{ id: string; productId: string }> }) {
  const { id, productId } = await params;
  const { person, seller } = await loadSeller(id, `/sell/${id}/products/${productId}`, productId);
  const product = await sellerProduct(db(), person.id, id, productId);
  if (!product) notFound();
  return (
    <SettingsPage back={{ href: `/sell/${id}/products`, label: `${seller.name}: products` }} title={product.name}>
      <Section title="Details" lead="Changes show on your page right away. Reservations already made keep the price they were made at.">
        <ProductForm sellerId={id} product={product} />
      </Section>
      <Section title="Remove" lead="For something you no longer sell. It comes off your page and every pickup time.">
        <ArchiveProductForm sellerId={id} productId={product.id} />
      </Section>
    </SettingsPage>
  );
}
