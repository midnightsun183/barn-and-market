import { formatPrice, newReservationCounts, sellerProducts } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/forms";
import { Notice } from "@/components/notice";
import { Section, SettingsPage } from "@/components/page";
import { SellerTabs } from "@/components/seller-tabs";
import { loadSeller } from "@/lib/seller-page";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Products", robots: { index: false } };

const SAVED: Record<string, string> = { added: "Added. Set how many are available on each pickup time.", edited: "Saved.", removed: "Removed. Past reservations keep their copy." };

export default async function Products({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { person, seller } = await loadSeller(id, `/sell/${id}/products`);
  const [products, waiting] = await Promise.all([sellerProducts(db(), person.id, id), newReservationCounts(db(), person.id)]);
  const saved = SAVED[(await searchParams).saved ?? ""];
  return (
    <SettingsPage back={{ href: "/sell", label: "Your pages" }} title={seller.name}>
      <SellerTabs sellerId={id} current="products" waiting={waiting[id]} />
      <div className="pt-6">{saved && <Notice>{saved}</Notice>}</div>
      <Section title="Products" lead="What you sell, and the price per unit. You set how many are available on each pickup time.">
        {products.length === 0 ? (
          <p className="text-[15px] leading-relaxed text-body">Nothing yet. Add what you sell below; it stays here for every pickup time.</p>
        ) : (
          <ul className="border-b border-line">
            {products.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-4 border-t border-line py-4">
                <div className="min-w-0">
                  <p className="font-medium break-words">{p.name}</p>
                  <p className="text-[15px] tabular-nums text-body">{formatPrice(p.price_cents, p.unit)}</p>
                  {p.description && <p className="mt-0.5 line-clamp-1 text-sm text-muted">{p.description.split("\n")[0]}</p>}
                </div>
                <Link href={`/sell/${id}/products/${p.id}`} className="link flex min-h-11 flex-none items-center text-[15px]" aria-label={`Edit ${p.name}`}>Edit</Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="add" title="Add a product" lead="One per thing you sell. Different sizes, like a half dozen and a dozen, are separate products.">
        <ProductForm key={products.length} sellerId={id} />
      </Section>
    </SettingsPage>
  );
}
