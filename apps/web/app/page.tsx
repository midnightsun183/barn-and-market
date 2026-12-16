import { parseWhere, resolveWhere, searchDirectory } from "@bam/domain";
import { cookies } from "next/headers";
import Link from "next/link";
import { GrowerCard } from "@/components/listing";
import { db } from "@/lib/server";
import { SITE_NAME } from "@/lib/site";

/** Real growers only, nearest first when we know where. A database problem must not take down the home page. */
async function growers() {
  const place = (await cookies()).get("near")?.value; // outside the try: Next uses a throw here to mark the page as per-visitor
  try {
    const where = await resolveWhere(db(), parseWhere(place));
    const near = where.found ? where.center : undefined;
    return { label: near?.label, listings: (await searchDirectory(db(), { near, claimedOnly: true, limit: 3 })).listings };
  } catch (error) {
    console.error(error);
    return { label: undefined, listings: [] };
  }
}

const steps = [
  ["Make or claim your page", "Many farms are already listed from public records. If yours is here, claim it. If not, add it."],
  ["Say what you grow", "Tell neighbors who you are, what you offer and where to find you. You choose whether your address is shown."],
  ["Be found nearby", "People searching for local food near you will see your page."],
] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ goodbye?: string }> }) {
  const [{ label, listings }, { goodbye }] = await Promise.all([growers(), searchParams]);
  return (
    <>
      {goodbye && <p role="status" className="bg-mist px-5 py-3 text-center text-[15px]">Your account has been deleted.</p>}
      <section className="mx-auto flex max-w-[820px] flex-col items-center gap-3 px-5 pb-6 pt-9 text-center md:gap-4 md:px-6 md:pb-10 md:pt-16">
        {label && label !== "you" && <div className="eyebrow">Near {label}</div>}
        <h1 className="disp text-4xl md:text-[clamp(40px,5.6vw,68px)]">Know the people <em className="text-clay">who grow your food</em></h1>
        <p className="max-w-[600px] text-base leading-relaxed text-body md:text-lg">
          {SITE_NAME} brings together the farms, stands, CSAs and backyard gardens near you, and the neighbors who buy from them.
        </p>
      </section>

      <section aria-label="Choose your path" className="mx-auto grid max-w-[1180px] gap-3.5 px-4 pb-10 md:grid-cols-2 md:gap-6 md:px-6 md:pb-[72px]">
        <div className="flex flex-col gap-3.5 rounded-md bg-sand px-5 py-6 md:gap-[18px] md:p-10">
          <div className="eyebrow !text-clay">For shoppers &amp; CSA members</div>
          <h2 className="h2">I'm looking for local food</h2>
          <p className="hidden leading-[1.65] text-body md:block">Find farms, stands, markets and CSAs near you, and buy from the people who grow it.</p>
          <form action="/search" role="search" className="flex border-b border-ink">
            <label htmlFor="q" className="sr-only">What are you looking for?</label>
            <input id="q" name="q" type="search" maxLength={80} placeholder="Eggs, a farm, your town…" className="min-h-12 min-w-0 flex-1 bg-transparent px-0.5 text-base md:text-[17px]" />
            <button className="min-h-12 cursor-pointer px-1 text-[15px] font-medium text-clay">Search →</button>
          </form>
          <div className="flex flex-wrap gap-2">
            <Link href="/search?kind=stand" className="chip">Farm stands</Link>
            <Link href="/search?kind=csa" className="chip">CSAs</Link>
            <Link href="/search?kind=market" className="chip">Farmers markets</Link>
          </div>
        </div>
        <div className="flex flex-col gap-3.5 rounded-md bg-mist px-5 py-6 md:gap-[18px] md:p-10">
          <div className="eyebrow !text-slate">For farms, stands &amp; gardeners</div>
          <h2 className="h2">I grow food and want to share it</h2>
          <p className="text-[15px] leading-[1.6] text-body-cool md:text-base md:leading-[1.65]">A page of your own where neighbors can find you. No website needed, and it's free.</p>
          <div className="flex flex-col gap-2.5 md:flex-row">
            <Link href="/sell/new" className="btn-dark">Create your farm page</Link>
            <Link href="/claim" className="btn-line">Claim your farm</Link>
          </div>
          <div className="flex flex-wrap gap-x-5 text-[15px]">
            <Link href="/how-it-works" className="link py-2">How it works</Link>
            <Link href="/help#gardeners" className="link py-2">Backyard gardeners</Link>
          </div>
        </div>
      </section>

      {listings.length > 0 && (
        <section className="border-t border-line">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-[18px] py-9 md:gap-9 md:px-6 md:py-[72px]">
            <div className="flex items-end justify-between gap-3 px-5 md:px-0">
              <div className="flex flex-col gap-1.5 md:gap-2.5">
                <div className="eyebrow">Meet the growers</div>
                <h2 className="h2">A few of your neighbors</h2>
              </div>
              <Link href="/search" className="link whitespace-nowrap py-2 text-[15px]">See all</Link>
            </div>
            <div className="flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 md:grid md:grid-cols-3 md:gap-9 md:overflow-visible md:px-0">
              {listings.map((l) => <GrowerCard key={l.id} listing={l} />)}
            </div>
          </div>
        </section>
      )}

      <section className="border-y border-line bg-card">
        <div className="wrap flex flex-col gap-3.5 py-9 md:flex-row md:items-center md:justify-between md:gap-12 md:py-[72px]">
          <div className="flex max-w-[640px] flex-col gap-2.5">
            <div className="eyebrow">Community supported agriculture</div>
            <h2 className="h2">Belong to a farm <em className="text-clay">for a season</em></h2>
            <p className="leading-[1.65] text-body">A CSA share is a standing invitation to a farm's table. You agree the details and pay the farm directly.</p>
          </div>
          <Link href="/search?kind=csa" className="btn-line">Find a CSA</Link>
        </div>
      </section>

      <section className="bg-mist">
        <div className="wrap flex flex-col gap-6 py-9 md:flex-row md:gap-12 md:py-[72px]">
          <div className="flex flex-col items-start gap-3.5 md:flex-1">
            <div className="eyebrow !text-slate">For growers</div>
            <h2 className="h2">Your farm, <em>your page</em></h2>
            <p className="leading-[1.65] text-body-cool">Many small farms don't have a website or social media, and don't need one. If you already have a website, we'll point to it.</p>
            <Link href="/sell/new" className="btn-dark mt-1.5 max-md:w-full">Create your farm page</Link>
          </div>
          <ol className="md:flex-[1.15]">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex gap-4 border-t border-mist-line py-4 last:border-b md:gap-5 md:py-5">
                <span className="disp w-6 flex-none text-[22px] italic text-slate md:text-[28px]">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-[15px] leading-[1.6] text-body-cool">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap grid gap-6 py-9 md:grid-cols-3 md:gap-10 md:py-[72px]">
        {[["Every grower counts", "Family farms, CSAs and backyard gardens, side by side."], ["Money stays close to home", "You pay the person who grew it, directly."]].map(([title, text]) => (
          <div key={title} className="flex flex-col gap-1.5 md:gap-2">
            <h3 className="disp text-xl md:text-[22px]">{title}</h3>
            <p className="text-[15px] leading-[1.65] text-body">{text}</p>
          </div>
        ))}
        <form action="/claim" role="search" className="flex flex-col gap-2">
          <label htmlFor="farm" className="disp text-xl md:text-[22px]">Is your farm already here?</label>
          <div className="flex border-b border-ink">
            <input id="farm" name="q" type="search" maxLength={80} placeholder="Farm name or town" className="min-h-12 min-w-0 flex-1 bg-transparent px-0.5 text-base" />
            <button className="min-h-12 cursor-pointer text-[15px] font-medium text-clay">Find it →</button>
          </div>
        </form>
      </section>
    </>
  );
}
