import { KIND_LABEL, newReservationCounts } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { CopyLink } from "@/components/copy-link";
import { ConfirmDialog, RemoveSellerForm, SellerForm } from "@/components/forms";
import { Section, SettingsPage } from "@/components/page";
import { SellerTabs } from "@/components/seller-tabs";
import { loadSeller } from "@/lib/seller-page";
import { db } from "@/lib/server";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Edit your page", robots: { index: false } };

export default async function EditSeller({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ claimed?: string }> }) {
  const { id } = await params;
  const { person, seller } = await loadSeller(id, `/sell/${id}`);
  const waiting = await newReservationCounts(db(), person.id);
  const url = `${SITE_URL}/s/${seller.slug}`;
  return (
    <SettingsPage
      back={{ href: "/sell", label: "Your pages" }}
      title={seller.name}
      lead={<p>{KIND_LABEL[seller.kind]} · {seller.town}, {seller.state}</p>}
      actions={
        <>
          <Link href={`/s/${seller.slug}`} className="btn-dark max-md:flex-1">View your page</Link>
          <CopyLink url={url} className="btn-line max-md:flex-1" />
        </>
      }
    >
      <SellerTabs sellerId={id} current="page" waiting={waiting[id]} />
      {(await searchParams).claimed && (
        <p role="status" className="mb-2 mt-6 rounded-sm bg-mist p-4 text-[15px] leading-relaxed text-body-cool">
          <strong className="font-medium text-ink">This page is yours now.</strong> Check what we had on record, and choose who can see your address.
        </p>
      )}
      <SellerForm seller={seller} />
      <Section id="remove" title="Remove this page" lead="For when you stop selling, or no longer want to be listed.">
        {seller.role === "owner" ? (
          <>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-body marker:text-line-deep">
              <li>Your page comes off the site and out of search right away.</li>
              <li>Its link, and any QR code printed with it, stops working.</li>
              <li>We won&rsquo;t add it again from public farm directories.</li>
            </ul>
            <ConfirmDialog trigger="Remove this page" title={`Remove ${seller.name}?`}>
              <p className="mb-5 leading-relaxed text-body">This can&rsquo;t be undone. If you want to come back later, you&rsquo;ll need to create a new page with a new link.</p>
              <RemoveSellerForm sellerId={seller.id} name={seller.name} />
            </ConfirmDialog>
          </>
        ) : (
          <p className="text-[15px] leading-relaxed text-body">Only an owner of this page can remove it. If that&rsquo;s a problem, <Link href="/contact" className="link">get in touch</Link>.</p>
        )}
      </Section>
    </SettingsPage>
  );
}
