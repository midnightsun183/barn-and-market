import type { Metadata } from "next";
import Link from "next/link";
import { SellerForm } from "@/components/forms";
import { SettingsPage } from "@/components/page";
import { getProfile, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Create your farm page", robots: { index: false } };

export default async function NewSeller() {
  await requirePerson("/sell/new");
  const role = (await getProfile())?.primary_role;
  return (
    <SettingsPage
      back={{ href: "/sell", label: "Your pages" }}
      title="Create your farm page"
      lead={<p>It takes about five minutes. Your farm may already be listed from public records: <Link href="/claim" className="link">check first</Link>, so it doesn&rsquo;t appear twice.</p>}
    >
      <SellerForm kind={role === "gardener" ? "gardener" : role === "grower" ? "farm" : undefined} />
    </SettingsPage>
  );
}
