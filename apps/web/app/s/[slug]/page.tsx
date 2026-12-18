import { formatDay, formatPrice, getSeller, getShop, KIND_LABEL, mySellers, todayEastern } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Initial } from "@/components/listing";
import { DateMark, hours } from "@/components/pickup";
import { db, getPerson } from "@/lib/server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ new?: string }> };
const find = cache((slug: string) => getSeller(db(), slug));
/** "Sat, Dec 19" */
const shortDay = (date: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await find((await params).slug);
  if (!s) return { title: "Not found" };
  return {
    title: `${s.name}, ${s.town}, ${s.state}`,
    description: (s.description || `${KIND_LABEL[s.kind]} in ${s.town}, ${s.state}.`).slice(0, 160),
    alternates: { canonical: `/s/${s.slug}` },
  };
}

export default async function SellerPage({ params, searchParams }: Props) {
  const s = await find((await params).slug);
  if (!s) notFound();
  const person = await getPerson();
  const isMine = s.claimed && person ? (await mySellers(db(), person.id)).some((m) => m.id === s.id) : false;
  const isNew = (await searchParams).new && isMine;
  const shop = s.claimed ? (await getShop(db(), person?.id ?? null, s.id, todayEastern(new Date()))).filter((p) => p.products.length > 0) : [];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: s.name, url: `${SITE_URL}/s/${s.slug}`, description: s.description || undefined,
    address: { "@type": "PostalAddress", streetAddress: s.address ?? undefined, addressLocality: s.town, addressRegion: s.state, addressCountry: "US" },
  };
  return (
    <article className="wrap py-7 md:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {isNew && <p role="status" className="mb-6 rounded-sm bg-mist p-4 text-[15px]">Your page is live. Share this link anywhere: <strong className="break-all">{SITE_URL}/s/{s.slug}</strong></p>}
      <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
        <Initial name={s.name} kind={s.kind} className="h-44 text-6xl md:aspect-[4/3] md:h-auto md:text-8xl" />
        <div className="flex min-w-0 flex-col items-start gap-4">
          <div className="eyebrow">{KIND_LABEL[s.kind]} · {s.town}, {s.state}</div>
          <h1 className="disp text-[34px] break-words md:text-[52px]">{s.name}</h1>
          {isMine && <Link href={`/sell/${s.id}`} className="btn-line">Edit your page</Link>}
          {shop[0] && (
            <a href="#reserve-title" className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-butter px-4 text-[15px] no-underline hover:bg-mustard">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-rust" />
              Reserve for pickup · {shortDay(shop[0].pickup_on)}
            </a>
          )}
          {s.description && <p className="whitespace-pre-line leading-[1.7] text-body md:text-[17px]">{s.description}</p>}
          {s.offerings && <div><h2 className="eyebrow mb-1">What they offer</h2><p className="leading-[1.65]">{s.offerings}</p></div>}
          <div>
            <h2 className="eyebrow mb-1">Where to find them</h2>
            {s.address ? (
              <p className="leading-[1.65]">{s.address}<br />
                <a className="link inline-block py-2" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`} rel="noopener noreferrer">Get directions</a>
              </p>
            ) : (
              <p className="leading-[1.65]">{s.town}, {s.state}. {s.claimed ? "They keep their exact address private." : "We don't show exact addresses until a farm says it's all right."}</p>
            )}
          </div>
          {s.websiteUrl && <a href={s.websiteUrl} rel="nofollow noopener noreferrer" className="btn-dark max-w-full break-all max-md:w-full">Visit their website</a>}
        </div>
      </div>
      {shop.length > 0 ? (
        <section aria-labelledby="reserve-title" className="mt-12 border-t border-line pt-9 md:mt-16 md:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
            <h2 id="reserve-title" className="h2 scroll-mt-24">Reserve for <em>pickup</em></h2>
            <p className="max-w-[26rem] leading-[1.65] text-body">Reserve now, pay {s.name} at pickup. They confirm by email.</p>
          </div>
          <ul className="mt-7 grid gap-x-10 md:grid-cols-2">
            {shop.map((p) => (
              <li key={p.id} className="flex gap-4 border-t border-line py-6 md:gap-5">
                <DateMark date={p.pickup_on} />
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div>
                    <h3 className="disp text-[22px]">{formatDay(p.pickup_on)}</h3>
                    <p className="text-[15px] text-body">{hours(p)} · <span className="break-words">{p.where_note}</span></p>
                  </div>
                  <ul className="text-[15px]">
                    {p.products.map((x) => (
                      <li key={x.id} className="flex items-baseline gap-2 py-1">
                        <span className="min-w-0 break-words">{x.name}</span>
                        <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-4px] border-b border-dotted border-line-deep" />
                        <span className="flex-none tabular-nums text-body">{formatPrice(x.price_cents, x.unit)}</span>
                        <span className="w-[4.5rem] flex-none text-right text-sm tabular-nums text-muted">{x.available} left</span>
                      </li>
                    ))}
                  </ul>
                  {!isMine && <Link href={`/s/${s.slug}/reserve/${p.id}`} className="btn-dark self-start max-md:w-full" aria-label={`Reserve for ${formatDay(p.pickup_on)}`}>Reserve</Link>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        isMine && (
          <p className="mt-10 rounded-sm bg-sand px-4 py-3 text-[15px] leading-relaxed md:mt-14">
            Shoppers can&rsquo;t reserve yet. <Link href={`/sell/${s.id}/pickups`} className="link font-medium">Add a pickup time</Link> with something available.
          </p>
        )
      )}
      {!s.claimed && (
        <aside className="mt-10 rounded-md bg-mist px-5 py-6 md:mt-14 md:flex md:items-center md:justify-between md:gap-10 md:p-10">
          <div className="max-w-[620px]">
            <h2 className="disp text-2xl">Is this your {s.kind === "market" ? "market" : "farm"}?</h2>
            <p className="mt-2 leading-[1.65] text-body-cool">{SITE_NAME} made this page from public USDA listings. Nobody from {s.name} has checked it yet, so please confirm details before you visit.</p>
          </div>
          <div className="mt-5 flex flex-none flex-col gap-2.5 md:mt-0">
            <Link href={`/claim/${s.slug}`} className="btn-dark">Claim this page</Link>
            <Link href={`/remove/${s.slug}`} className="link py-2 text-center text-[15px]">Ask us to remove it</Link>
          </div>
        </aside>
      )}
    </article>
  );
}
