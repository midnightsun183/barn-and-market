import type { Metadata } from "next";
import { WelcomeForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { safeNext } from "@/lib/safe-next";
import { requirePerson } from "@/lib/server";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  await requirePerson(`/welcome?next=${encodeURIComponent(next)}`);
  return <FormPage title="Welcome" lead="You can do any of these later, whatever you choose now."><WelcomeForm next={next} /></FormPage>;
}
