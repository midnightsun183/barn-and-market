import type { Metadata } from "next";
import Link from "next/link";
import { SellerForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { getProfile, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Create your farm page", robots: { index: false } };

export default async function NewSeller() {
  await requirePerson("/sell/new");
  const role = (await getProfile())?.primary_role;
  return (
    <FormPage title="Create your farm page" lead={<>Your farm may already be listed. <Link href="/claim" className="link">Check first</Link>, so it doesn't appear twice.</>}>
      <SellerForm kind={role === "gardener" ? "gardener" : role === "grower" ? "farm" : undefined} />
    </FormPage>
  );
}
