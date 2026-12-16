import { KIND_LABEL, myClaims, mySellers } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { db, getPerson } from "@/lib/server";

export const metadata: Metadata = { title: "Sell with us", description: "A free page for your farm, stand, CSA, market or garden." };

export default async function Sell() {
  const person = await getPerson();
  const [farms, claims] = person ? await Promise.all([mySellers(db(), person.id), myClaims(db(), person.id)]) : [[], []];
  if (farms.length === 0 && claims.length === 0) {
    return (
      <div className="bg-mist">
        <div className="mx-auto max-w-[760px] px-5 py-12 md:py-20">
          <div className="eyebrow !text-slate">For farms, stands, CSAs, markets &amp; gardeners</div>
          <h1 className="disp mt-3 text-[36px] md:text-[56px]">Your farm, <em>your page</em></h1>
          <p className="mt-4 text-[17px] leading-[1.65] text-body-cool">A free page where neighbors can find you and see what you grow. No website needed. If you have one, we'll point to it.</p>
          <div className="mt-7 flex gap-3 max-md:flex-col">
            <Link href="/sell/new" className="btn-dark">Create your farm page</Link>
            <Link href="/claim" className="btn-line">Claim your farm</Link>
          </div>
          <p className="mt-6 text-[15px] leading-relaxed text-body-cool">You decide whether your address is shown. If you grow at home as a hobby, it never is.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[760px] px-5 py-9 md:py-16">
      <h1 className="disp text-[34px] md:text-[48px]">Your farm pages</h1>
      <ul className="mt-6">
        {farms.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 last:border-b">
            <div className="min-w-0">
              <h2 className="disp break-words text-[21px]">{f.name}</h2>
              <p className="mt-1 text-sm text-muted">{KIND_LABEL[f.kind]} · {f.town}, {f.state}</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/s/${f.slug}`} className="chip" aria-label={`View ${f.name}`}>View</Link>
              <Link href={`/sell/${f.id}`} className="chip" aria-label={`Edit ${f.name}`}>Edit</Link>
            </div>
          </li>
        ))}
        {claims.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 last:border-b">
            <div><h2 className="disp text-[21px]">{c.name}</h2><p className="mt-1 text-sm text-muted">{c.status === "in_review" ? "Claim being checked by our team" : "Claim waiting for your code"}</p></div>
            {c.status === "code_sent" && <Link href={`/claim/${c.slug}`} className="chip">Continue</Link>}
          </li>
        ))}
      </ul>
      <div className="mt-7 flex gap-3 max-md:flex-col">
        <Link href="/sell/new" className="btn-line">Add another page</Link>
        <Link href="/claim" className="btn-line">Claim a farm</Link>
      </div>
    </div>
  );
}
