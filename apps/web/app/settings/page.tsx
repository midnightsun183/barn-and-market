import { mySellers } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDialog, DeleteForm, NameForm } from "@/components/forms";
import { Section, SettingsPage } from "@/components/page";
import { signOut } from "@/lib/actions";
import { db, getProfile, requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function Settings() {
  const person = await requirePerson("/settings");
  const [profile, farms] = await Promise.all([getProfile(), mySellers(db(), person.id)]);
  const owned = farms.filter((f) => f.role === "owner");
  return (
    <SettingsPage title="Your account" lead={<p>Signed in as <strong className="font-medium text-ink break-all">{person.email}</strong></p>}>
      <Section id="profile" title="Profile" lead="How you appear to farms and to our team.">
        <NameForm name={profile?.display_name ?? ""} />
      </Section>

      <Section id="reservations" title="Reservations" lead="Food you've reserved from farms.">
        <Link href="/orders" className="btn-line self-start max-md:w-full">Your reservations</Link>
      </Section>

      <Section id="pages" title="Farm pages" lead="Edit, share or remove the pages you run.">
        {farms.length > 0 ? (
          <ul className="border-b border-line">
            {farms.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-4 border-t border-line py-3">
                <span className="min-w-0 break-words">{f.name}</span>
                <Link href={`/sell/${f.id}`} className="link flex-none py-2 text-[15px]" aria-label={`Manage ${f.name}`}>Manage</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] leading-relaxed text-body">You don&rsquo;t run any pages yet.</p>
        )}
        <Link href="/sell" className="btn-line self-start max-md:w-full">{farms.length > 0 ? "Go to your pages" : "Create or claim a page"}</Link>
      </Section>

      <Section id="session" title="Sign-in" lead="We email you a code each time, so there's no password to change.">
        <div className="flex flex-wrap gap-3">
          {profile?.isAdmin && <Link href="/admin" className="btn-line max-md:flex-1">Admin</Link>}
          <form action={signOut} className="max-md:flex-1"><button className="btn-line w-full">Sign out</button></form>
        </div>
      </Section>

      <Section id="delete" title="Delete your account" lead="Erases your name and email. This can't be undone.">
        <p className="text-[15px] leading-relaxed text-body">
          {owned.length === 0 ? (
            "You don't own any farm pages, so nothing else is affected."
          ) : (
            <>
              {owned.length === 1 ? <strong className="font-medium text-ink">{owned[0]?.name}</strong> : `Your ${owned.length} farm pages`}{" "}
              {owned.length === 1 ? "is" : "are"} taken down too, unless someone else also owns {owned.length === 1 ? "it" : "them"}. To hand a page to someone first, <Link href="/contact" className="link">contact us</Link>.
            </>
          )}
        </p>
        <ConfirmDialog trigger="Delete my account" title="Delete your account?">
          <p className="mb-5 leading-relaxed text-body">
            Your name and email are erased and you&rsquo;re signed out.
            {owned.length > 0 && " Farm pages only you own are taken down and won't be added again."}
          </p>
          <DeleteForm />
        </ConfirmDialog>
      </Section>
    </SettingsPage>
  );
}
