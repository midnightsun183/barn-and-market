import { KINDS, parseWhere, resolveWhere, searchDirectory, type SellerKind } from "@bam/domain";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ListingRow } from "@/components/listing";
import { MapView } from "@/components/map-view";
import { NearMe } from "@/components/near-me";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Find local food", robots: { index: false } };
const PAGE = 30;
const PLURAL: Record<SellerKind, string> = { farm: "Farms", stand: "Stands", csa: "CSAs", gardener: "Gardens", restaurant_store: "Stores and kitchens", market: "Markets" };

type Params = Record<"q" | "near" | "kind" | "page" | "view", string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

export default async function Search({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  let q = one(params.q).slice(0, 80);
  const asked = params.near !== undefined;
  let near = asked ? one(params.near) : ((await cookies()).get("near")?.value ?? "");
  // The home page has one box. "14850" or "Ithaca, NY" there is a place, not a thing to buy.
  const typed = parseWhere(q);
  if (!one(params.near) && typed && (typed.type !== "town" || typed.state)) [near, q] = [q, ""];
  const kind = KINDS.find((k) => k === one(params.kind));
  const page = Math.min(Math.max(Math.trunc(Number(one(params.page))) || 1, 1), 60);

  const where = await resolveWhere(db(), parseWhere(near));
  const center = where.found ? where.center : undefined;
  const { listings, more } = await searchDirectory(db(), { text: q, kinds: kind && [kind], near: center, limit: PAGE, offset: (page - 1) * PAGE });

  const link = (change: Partial<Record<keyof Params, string>>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, near, kind, view: one(params.view), ...change })) if (v) next.set(k, v);
    return `/search?${next}`;
  };
  const tiles = process.env.NEXT_PUBLIC_TILES_URL;
  const showMap = Boolean(tiles) && one(params.view) === "map";
  const atYou = center?.label === "you";

  return (
    <div className="wrap py-7 md:py-12">
      <h1 className="h2">{kind ? PLURAL[kind] : "Local food"}{center ? ` near ${center.label}` : ""}</h1>
      <form action="/search" role="search" className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="q" className="sr-only">What are you looking for?</label>
          <input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Eggs, honey, a farm…" className="field" />
        </div>
        <div className="relative">
          <label htmlFor="near" className="sr-only">Town or ZIP code</label>
          <input id="near" name="near" key={near} defaultValue={atYou ? "" : near} maxLength={80} placeholder={atYou ? "Your location" : "Town or ZIP code"} className="field pr-28" autoComplete="postal-code" />
          <NearMe q={q} kind={kind} />
        </div>
        {kind && <input type="hidden" name="kind" value={kind} />}
        <button className="btn-dark">Search</button>
      </form>
      <nav aria-label="Type" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:flex-wrap md:px-0">
        <Link href={link({ kind: "" })} aria-current={kind ? undefined : "true"} className="chip flex-none">All</Link>
        {KINDS.map((k) => (
          <Link key={k} href={link({ kind: k })} aria-current={kind === k ? "true" : undefined} className="chip flex-none">{PLURAL[k]}</Link>
        ))}
      </nav>

      {!where.found && near && (
        <div role="status" className="mt-5 rounded-sm bg-butter p-4 text-[15px] leading-relaxed">
          {where.reason === "choose" ? (
            <>
              <p>There's more than one {near}. Which one?</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {where.choices.map((c) => <li key={c}><Link href={link({ near: c })} className="chip">{c}</Link></li>)}
              </ul>
            </>
          ) : (
            <p>We couldn't find "{near}". Try a ZIP code, or a town and state such as Ithaca, NY.</p>
          )}
        </div>
      )}

      {tiles && (
        <div className="mt-4 flex gap-2">
          <Link href={link({ view: "" })} aria-current={showMap ? undefined : "true"} className="chip">List</Link>
          <Link href={link({ view: "map" })} aria-current={showMap ? "true" : undefined} className="chip">Map</Link>
        </div>
      )}
      {showMap && tiles && listings.length > 0 && <MapView tiles={tiles} center={center} listings={listings.map(({ slug, name, lat, lng, exact, town }) => ({ slug, name, lat, lng, exact, town }))} />}

      {listings.length > 0 ? (
        <ul className="mt-6">{listings.map((l) => <ListingRow key={l.id} listing={l} />)}</ul>
      ) : (
        <div className="mt-8 max-w-[560px] border-t border-line pt-8">
          <h2 className="disp text-2xl">{page > 1 ? "That's everything" : "Nothing here yet"}</h2>
          <p className="mt-2 leading-relaxed text-body">{page > 1 ? "You've reached the end of the list." : "Try fewer words or a different type. If you know a grower who should be here, tell them about us."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={page > 1 ? link({}) : link({ q: "", kind: "" })} className="btn-line">{page > 1 ? "Back to the start" : "Clear the search"}</Link>
            <Link href="/sell/new" className="btn-line">Add a farm</Link>
          </div>
        </div>
      )}
      {(more || page > 1) && listings.length > 0 && (
        <nav aria-label="Pages" className="mt-6 flex gap-3">
          {page > 1 && <Link href={link({ page: String(page - 1) })} className="btn-line">Previous</Link>}
          {more && <Link href={link({ page: String(page + 1) })} className="btn-line">Next</Link>}
        </nav>
      )}
    </div>
  );
}
