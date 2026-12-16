import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "How it works" };
export default function HowItWorks() {
  return (
    <div className="prose-page">
      <h1>How it works</h1>
      <p>{SITE_NAME} is a directory of small farms, stands, CSAs, farmers markets and backyard gardens.</p>
      <h2>If you're looking for food</h2>
      <p>Search by what you want, or by town or ZIP code. Each page tells you who grows the food, what they offer and how to find them. You don't need an account.</p>
      <p>You buy from the grower and pay them directly. We don't take a cut.</p>
      <h2>If you grow food</h2>
      <p>Many farms are already here, from public USDA records. <Link href="/claim">Look for yours</Link> and claim it. If it isn't here, <Link href="/sell/new">create a page</Link>.</p>
      <h2>Pages nobody has claimed</h2>
      <p>These say so clearly. We show the town but not the street address, because many farms are also homes. Farmers markets are the exception: their address is public. Any farm can <Link href="/claim">ask to be removed</Link>.</p>
      <h2>What's next</h2>
      <p>We're working on reservations, so you can set food aside and pay the farm when you pick it up.</p>
    </div>
  );
}
