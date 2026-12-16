import { formatDistance, KIND_LABEL, type ListingCard, type SellerKind } from "@bam/domain";
import Link from "next/link";

const tint: Record<SellerKind, string> = {
  farm: "bg-sand-deep text-clay", stand: "bg-sand-deep text-clay", csa: "bg-mist text-slate",
  market: "bg-mist text-slate", gardener: "bg-butter text-[#7A5A1E]", restaurant_store: "bg-butter text-[#7A5A1E]",
};
/** Stands where the farm's own photo will go. */
export const Initial = ({ name, kind, className }: { name: string; kind: SellerKind; className: string }) => (
  <div aria-hidden="true" className={`flex items-center justify-center rounded-sm ${tint[kind]} ${className}`}>
    <span className="disp italic">{(/[\p{L}\p{N}]/u.exec(name)?.[0] ?? "").toUpperCase()}</span>
  </div>
);

export const whereText = (l: Pick<ListingCard, "meters" | "exact" | "town" | "state">) =>
  [`${l.town}, ${l.state}`, l.meters === null ? null : formatDistance(l.meters, l.exact)].filter(Boolean).join(" · ");

export function GrowerCard({ listing: l }: { listing: ListingCard }) {
  return (
    <article className="relative flex w-[270px] flex-none snap-start flex-col gap-2.5 md:w-auto md:gap-3.5">
      <Initial name={l.name} kind={l.kind} className="h-[190px] text-5xl md:aspect-[4/3] md:h-auto md:text-[56px]" />
      <div className="eyebrow">{KIND_LABEL[l.kind]} · {l.town}</div>
      <h3 className="disp text-[21px] md:text-2xl">
        <Link href={`/s/${l.slug}`} className="hover:text-clay after:absolute after:inset-0">{l.name}</Link>
      </h3>
      {(l.description || l.offerings) && <p className="line-clamp-3 text-[15px] leading-relaxed text-body">{l.description || l.offerings}</p>}
    </article>
  );
}

export function ListingRow({ listing: l }: { listing: ListingCard }) {
  return (
    <li className="relative flex gap-4 border-t border-line py-5 last:border-b">
      <Initial name={l.name} kind={l.kind} className="size-16 flex-none text-2xl" />
      <div className="min-w-0 flex-1">
        <div className="eyebrow">{KIND_LABEL[l.kind]}</div>
        <h2 className="disp mt-1 text-[21px] break-words">
          <Link href={`/s/${l.slug}`} className="hover:text-clay after:absolute after:inset-0">{l.name}</Link>
        </h2>
        <div className="mt-1 text-sm text-muted">{whereText(l)}</div>
        {(l.offerings || l.description) && <p className="mt-1.5 line-clamp-2 text-[15px] leading-normal text-body">{l.offerings || l.description}</p>}
      </div>
    </li>
  );
}
