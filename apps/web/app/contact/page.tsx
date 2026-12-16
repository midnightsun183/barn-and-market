import type { Metadata } from "next";
import { ContactForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { getPerson } from "@/lib/server";

export const metadata: Metadata = { title: "Contact" };

export default async function Contact() {
  return <FormPage title="Contact us" lead="Questions, mistakes on a page, or an idea. A person reads every message."><ContactForm email={(await getPerson())?.email ?? ""} /></FormPage>;
}
