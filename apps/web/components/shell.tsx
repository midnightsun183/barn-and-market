import Link from "next/link";
import { connection } from "next/server";
import { getPerson } from "@/lib/server";
import { Mark, Wordmark } from "./logo";
import { PhoneMenu } from "./phone-menu";

const main = [
  ["/search", "Shop local"],
  ["/search?kind=csa", "CSAs"],
  ["/how-it-works", "How it works"],
  ["/sell", "Sell with us"],
] as const;

export async function Header() {
  await connection(); // every page shows who is signed in, so none can be prebuilt
  const signedIn = Boolean(await getPerson().catch(() => null));
  const account = signedIn ? (["/settings", "Account"] as const) : (["/sign-in", "Sign in"] as const);
  const mine = signedIn ? [["/orders", "Reservations"] as const] : [];
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper print:hidden md:static">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-ink focus:text-paper focus:px-4 focus:py-3">
        Skip to content
      </a>
      <div className="mx-auto flex max-w-[1180px] items-center justify-between px-4 py-2.5 md:px-6 md:py-[18px]">
        <Link href="/" className="flex items-center gap-2 no-underline md:gap-2.5">
          <Mark className="size-[30px] md:size-[34px]" />
          <Wordmark className="text-[21px] md:text-2xl" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm tracking-[0.02em] md:flex">
          {main.map(([href, label]) => (
            <Link key={href} href={href} className="py-2 hover:text-clay">{label}</Link>
          ))}
          <span aria-hidden="true" className="h-[18px] w-px bg-line-deep" />
          {mine.map(([href, label]) => <Link key={href} href={href} className="py-2 hover:text-clay">{label}</Link>)}
          <Link href={account[0]} className="py-2 hover:text-clay">{account[1]}</Link>
        </nav>
        <PhoneMenu links={[...main, ...mine, account]} />
      </div>
    </header>
  );
}

const columns = [
  ["Shop", [["/search", "Find farms"], ["/search?kind=csa", "CSAs"], ["/search?kind=market", "Farmers markets"]]],
  ["Grow", [["/sell/new", "Create a farm page"], ["/claim", "Claim your farm"], ["/pricing", "Pricing"]]],
  ["About", [["/how-it-works", "How it works"], ["/your-data", "Your data is yours"], ["/help", "Help"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]]],
] as const;

export function Footer() {
  return (
    <footer className="border-t border-line print:hidden">
      <div className="wrap grid grid-cols-2 gap-7 pb-28 pt-8 text-sm md:grid-cols-4 md:pb-14 md:pt-12">
        <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
          <Wordmark className="text-[22px]" />
          <div className="text-muted">Grown nearby, shared nearby.</div>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title} className="flex flex-col">
            <div className="eyebrow mb-1">{title}</div>
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="link py-1.5">{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <nav aria-label="Quick paths" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2.5 border-t border-line bg-card px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5 md:hidden">
        <Link href="/search" className="btn bg-sand">Buy food</Link>
        <Link href="/sell" className="btn bg-mist">Sell food</Link>
      </nav>
    </footer>
  );
}
