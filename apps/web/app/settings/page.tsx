import type { Metadata } from "next";
import { DeleteForm, NameForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { signOut } from "@/lib/actions";
import { getProfile, requirePerson } from "@/lib/server";
import Link from "next/link";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function Settings() {
  const person = await requirePerson("/settings");
  const profile = await getProfile();
  return (
    <FormPage title="Your account" lead={person.email}>
      <NameForm name={profile?.display_name ?? ""} />
      <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-8">
        <Link href="/sell" className="btn-line">Your farm pages</Link>
        {profile?.isAdmin && <Link href="/admin" className="btn-line">Admin</Link>}
        <form action={signOut}><button className="btn-line">Sign out</button></form>
      </div>
      <details className="mt-10 border-t border-line pt-6">
        <summary className="cursor-pointer py-2 font-medium">Delete your account</summary>
        <p className="my-4 leading-relaxed text-body">This can't be undone. Your name and email are erased. Any farm page that only you manage is taken down and won't be added again.</p>
        <DeleteForm />
      </details>
    </FormPage>
  );
}
