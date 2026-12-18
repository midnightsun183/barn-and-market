import { KIND_LABEL, myClaims, mySellers, newReservationCounts } from "@bam/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { CopyLink } from "@/components/copy-link";
import { Initial } from "@/components/listing";
import { SettingsPage } from "@/components/page";
import { db, getPerson } from "@/lib/server";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Sell with us", description: "A free page for your farm, stand, CSA, market or garden." };

const SHOWN: Record<string, string> = {
  area: "Town only",
  on_acceptance: "Town only, until you confirm a reservation",
  exact: "Full address shown",
};

/** Small things that make a page easier to find. Shown until they're done. */
const missing = (f: { description: string; offerings: string }) =>
  [
    !f.offerings.trim() && "List what you offer, so people searching for it find you.",
    !f.description.trim() && "Add a few words about who you are and how you grow.",
  ].filter((x): x is string => Boolean(x));

export default async function Sell({ searchParams }: { searchParams: Promise<{ removed?: string }> }) {
  const person = await getPerson();
  const [farms, claims, waiting] = person
    ? await Promise.all([mySellers(db(), person.id), myClaims(db(), person.id), newReservationCounts(db(), person.id)])
    : [[], [], {} as Record<string, number>];
  const removed = Boolean((await searchParams).removed) && Boolean(person);
  if (farms.length === 0 && claims.length === 0) return <Welcome removed={removed} />;
  return (
    <SettingsPage
      title="Your pages"
      lead={<p>Keep these up to date so neighbors know what you have. Changes show up right away.</p>}
      actions={<Link href="/sell/new" className="btn-dark max-md:flex-1">Add a page</Link>}
    >
      {removed && <Removed />}
      {farms.length > 0 && (
        <ul aria-label="Pages you manage" className="border-b border-line">
          {farms.map((f) => {
            const todo = missing(f);
            return (
              <li key={f.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-4 border-t border-line py-6 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6 md:py-7">
                <Initial name={f.name} kind={f.kind} className="size-14 flex-none text-2xl md:size-[72px] md:text-3xl" />
                <div className="min-w-0">
                  <h2 className="disp break-words text-[22px] md:text-[26px]">
                    <Link href={`/sell/${f.id}`} className="no-underline hover:text-clay">{f.name}</Link>
                  </h2>
                  <p className="mt-1 text-[15px] text-muted">{KIND_LABEL[f.kind]} · {f.town}, {f.state}</p>
                  <p className="mt-1 text-sm text-muted">Address: {SHOWN[f.visibility] ?? SHOWN.area}</p>
                  {(waiting[f.id] ?? 0) > 0 && (
                    <Link href={`/sell/${f.id}/pickups`} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-butter px-4 text-[15px] font-medium text-ink no-underline hover:bg-mustard">
                      <span className="tabular-nums">{waiting[f.id]}</span> new reservation{waiting[f.id] === 1 ? "" : "s"} <span aria-hidden="true">&rarr;</span>
                    </Link>
                  )}
                  <nav aria-label={`Manage ${f.name}`} className="mt-3 flex flex-wrap gap-2">
                    <Link href={`/sell/${f.id}/products`} className="chip">Products</Link>
                    <Link href={`/sell/${f.id}/pickups`} className="chip">Pickups &amp; reservations</Link>
                  </nav>
                  {todo.length > 0 && (
                    <ul aria-label={`To finish ${f.name}`} className="mt-3 flex flex-col gap-1.5">
                      {todo.map((t) => (
                        <li key={t} className="flex gap-2.5 text-[15px] leading-snug text-body">
                          <span aria-hidden="true" className="mt-[7px] size-1.5 flex-none rounded-full bg-mustard" />
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="col-span-2 flex flex-wrap gap-2.5 md:col-span-1 md:flex-col md:items-stretch">
                  <Link href={`/sell/${f.id}`} className="btn-dark max-md:flex-1" aria-label={`Edit ${f.name}`}>Edit</Link>
                  <Link href={`/s/${f.slug}`} className="btn-line max-md:flex-1" aria-label={`View ${f.name}`}>View</Link>
                  <CopyLink url={`${SITE_URL}/s/${f.slug}`} className="link min-h-11 px-1 text-[15px] text-body max-md:basis-full max-md:text-left md:text-center" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {claims.length > 0 && (
        <section aria-labelledby="claims-title" className="mt-12">
          <h2 id="claims-title" className="disp text-[22px] md:text-2xl">Claims in progress</h2>
          <ul className="mt-4 border-b border-line">
            {claims.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-5">
                <div className="min-w-0">
                  <h3 className="disp break-words text-xl">{c.name}</h3>
                  <p className="mt-1 text-[15px] text-muted">
                    {c.status === "in_review" ? "Our team is checking your claim. We'll email you." : "Waiting for the code we emailed to the farm."}
                  </p>
                </div>
                {c.status === "code_sent" && <Link href={`/claim/${c.slug}`} className="btn-line max-md:w-full">Enter the code</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-10 text-[15px] leading-relaxed text-body">
        Run another farm that&rsquo;s already listed? <Link href="/claim" className="link">Claim it</Link> instead of making a new page.
      </p>
    </SettingsPage>
  );
}

const Removed = () => (
  <p role="status" className="mb-8 rounded-sm border border-mist-line bg-mist px-4 py-3 text-[15px] leading-relaxed text-denim">
    Your page has been removed. Its link no longer works.
  </p>
);

function Welcome({ removed }: { removed: boolean }) {
  return (
    <div className="bg-mist">
      <div className="mx-auto max-w-[920px] px-5 py-12 md:py-20">
        {removed && <Removed />}
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-16">
          <div>
            <div className="eyebrow !text-slate">For farms, stands, CSAs, markets &amp; gardeners</div>
            <h1 className="disp mt-3 text-[36px] md:text-[56px]">Your farm, <em>your page</em></h1>
            <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.65] text-body-cool">A free page where neighbors can find you and see what you grow. No website needed. If you have one, we&rsquo;ll point to it.</p>
            <div className="mt-7 flex gap-3 max-md:flex-col">
              <Link href="/sell/new" className="btn-dark whitespace-nowrap">Create your farm page</Link>
              <Link href="/claim" className="btn-line whitespace-nowrap">Claim your farm</Link>
            </div>
          </div>
          <ol className="flex flex-col self-end border-b border-mist-line text-[15px] leading-relaxed text-body-cool">
            {[
              ["Already listed?", "Many farms are, from public USDA directories. Claim yours and it's yours to edit."],
              ["You choose what's shown", "Show your town only, or your full address. If you grow at home as a hobby, your address is never shown."],
              ["Free, and you can leave", "Listing is free, and customers pay you directly. Remove your page whenever you like."],
            ].map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] border-t border-mist-line py-4">
                <span aria-hidden="true" className="disp text-xl italic text-slate">{i + 1}</span>
                <span><strong className="block font-medium text-ink">{title}</strong>{body}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
