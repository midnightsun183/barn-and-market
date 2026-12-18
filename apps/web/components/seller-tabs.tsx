import Link from "next/link";

const TABS = [
  ["page", "Your page", ""],
  ["products", "Products", "/products"],
  ["pickups", "Pickups & reservations", "/pickups"],
] as const;
export type SellerTab = (typeof TABS)[number][0];

/** Moves between a farm's settings. Sits under the page title; scrolls sideways on a narrow phone. */
export function SellerTabs({ sellerId, current, waiting = 0 }: { sellerId: string; current: SellerTab; waiting?: number }) {
  return (
    <nav aria-label="Manage this page" className="tabs -mx-5 mb-2 overflow-x-auto border-b border-line px-5 print:hidden md:mx-0 md:px-0">
      <ul className="flex gap-6 whitespace-nowrap md:gap-8">
        {TABS.map(([key, label, path]) => (
          <li key={key}>
            <Link
              href={`/sell/${sellerId}${path}`}
              aria-current={key === current ? "page" : undefined}
              className="-mb-px flex min-h-12 items-center gap-2 border-b-2 border-transparent text-[15px] text-muted no-underline transition-colors hover:text-ink aria-[current]:border-ink aria-[current]:font-medium aria-[current]:text-ink"
            >
              {label}
              {key === "pickups" && waiting > 0 && (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-mustard px-1.5 text-xs font-medium tabular-nums text-ink">
                  {waiting}<span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
