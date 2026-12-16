import { searchDirectory } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { ListingRow } from "@/components/listing";
import { db } from "@/lib/server";

export const metadata: Metadata = { title: "Claim your farm" };

export default async function Claim({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  const { listings } = q ? await searchDirectory(db(), { text: q, limit: 30 }) : { listings: [] };
  return (
    <div className="mx-auto max-w-[760px] px-5 py-9 md:py-16">
      <h1 className="disp text-[34px] md:text-[48px]">Is your farm already here?</h1>
      <p className="mt-3 leading-[1.65] text-body">We list farms from public USDA records. Find yours, and we'll help you take over its page, or take it down.</p>
      <form action="/claim" role="search" className="mt-6 flex gap-3 max-md:flex-col">
        <label htmlFor="farm" className="sr-only">Farm name or town</label>
        <input id="farm" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Farm name or town" className="field" />
        <button className="btn-dark">Find it</button>
      </form>
      {listings.length > 0 && <ul className="mt-7">{listings.map((l) => <ListingRow key={l.id} listing={l} />)}</ul>}
      {q && (
        <p className="mt-7 leading-relaxed">
          {listings.length > 0 ? "Not here? " : `We don't have a farm matching "${q}". `}
          <Link href="/sell/new" className="link">Create a new page</Link>.
        </p>
      )}
    </div>
  );
}
