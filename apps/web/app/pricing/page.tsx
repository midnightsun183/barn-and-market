import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pricing" };
export default function Pricing() {
  return (
    <div className="prose-page">
      <h1>Pricing</h1>
      <p>It's free to list your farm and free to search.</p>
      <p>We don't handle payments. Customers pay you directly, in whatever way you already take money, and we don't take a share.</p>
      <p>If we ever add a paid feature, such as taking cards online, it will be optional and we'll tell you the price first.</p>
      <p><Link href="/sell/new" className="btn-dark mt-3">Create your farm page</Link></p>
    </div>
  );
}
