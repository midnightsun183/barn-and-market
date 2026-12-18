// Rules for products, pickup times and reservations. Plain functions, safe for pages.

export const UNITS = ["each", "dozen", "half_dozen", "lb", "oz", "bunch", "head", "pint", "quart", "half_gallon", "gallon", "jar", "bag", "box"] as const;
export type Unit = (typeof UNITS)[number];
export const UNIT_LABEL: Record<Unit, string> = {
  each: "each", dozen: "dozen", half_dozen: "half dozen", lb: "lb", oz: "oz", bunch: "bunch", head: "head",
  pint: "pint", quart: "quart", half_gallon: "half gallon", gallon: "gallon", jar: "jar", bag: "bag", box: "box",
};
export const unitLabel = (unit: string) => UNIT_LABEL[unit as Unit] ?? unit;

/** "3.50", "$3.50" and "3" are fine. Anything else, or more than $9,999.99, is null. */
export function toCents(text: string): number | null {
  const m = /^\$?\s*(\d{1,4})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}
export const formatCents = (cents: number) => `$${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
/** "$6.00 / dozen" */
export const formatPrice = (cents: number, unit: string) => `${formatCents(cents)} / ${unitLabel(unit)}`;

/** Today's date in US Eastern time, as "2026-12-20". Per-farm time zones come later. */
export const todayEastern = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
/** A date string moved by whole days, still as "YYYY-MM-DD". */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "09:00" or "09:00:00" to "9:00 AM". */
export function formatTime(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
/** "Saturday, December 20". Read as UTC, so the day never shifts. */
export const formatDay = (date: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
/** "Saturday, December 20 · 9:00 AM to 12:00 PM" */
export const formatPickup = (p: { pickupOn: string; startsAt: string; endsAt: string }) =>
  `${formatDay(p.pickupOn)} · ${formatTime(p.startsAt)} to ${formatTime(p.endsAt)}`;

// Reservation states. Every change goes through canMove.
//
//   (new) ─shopper─▶ requested ─farm─▶ confirmed ─farm─▶ picked_up
//                     │  │               │  │
//                farm │  │ shopper  farm │  │ shopper
//                     ▼  ▼               ▼  ▼
//                declined  cancelled ◀────────
//
// picked_up, declined and cancelled are final.
export const ORDER_STATUSES = ["requested", "confirmed", "picked_up", "declined", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type Mover = "farm" | "shopper";
const MOVES: Record<OrderStatus, Partial<Record<OrderStatus, Mover[]>>> = {
  requested: { confirmed: ["farm"], declined: ["farm"], cancelled: ["shopper"] },
  confirmed: { picked_up: ["farm"], cancelled: ["farm", "shopper"] },
  picked_up: {},
  declined: {},
  cancelled: {},
};
export const canMove = (from: OrderStatus, to: OrderStatus, by: Mover) => MOVES[from][to]?.includes(by) ?? false;
export const isOpen = (status: OrderStatus) => status === "requested" || status === "confirmed";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  requested: "Waiting for the farm",
  confirmed: "Confirmed",
  picked_up: "Picked up",
  declined: "Declined",
  cancelled: "Cancelled",
};
/** A request nobody answered before its day has passed isn't still "waiting". */
export const statusLabel = (status: OrderStatus, pickupOn: string, today: string) =>
  status === "requested" && pickupOn < today ? "Not confirmed" : STATUS_LABEL[status];

/** Why a move was refused, in words for whoever clicked a stale button. */
export function refusedMove(from: OrderStatus): string {
  switch (from) {
    case "picked_up": return "This reservation has already been picked up.";
    case "declined": return "This reservation was already declined.";
    case "cancelled": return "This reservation was already cancelled.";
    case "confirmed": return "This reservation is already confirmed.";
    default: return "This reservation can't be changed that way.";
  }
}

/** "2 × Eggs (dozen)" */
export const itemLine = (i: { quantity: number; name: string; unit: string }) => `${i.quantity} × ${i.name} (${unitLabel(i.unit)})`;
