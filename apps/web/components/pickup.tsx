import { formatTime, type OrderStatus } from "@bam/domain/rules";

const part = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** A pickup day at a glance: weekday over the day number, like a page torn from a desk calendar. */
export function DateMark({ date, className = "" }: { date: string; className?: string }) {
  return (
    <div aria-hidden="true" className={`flex w-[3.75rem] flex-none flex-col items-center self-start rounded-sm border border-line-deep bg-card py-1.5 ${className}`}>
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-rust">{part(date, { weekday: "short" })}</span>
      <span className="disp text-[28px] leading-none tabular-nums">{part(date, { day: "numeric" })}</span>
      <span className="text-[11px] uppercase tracking-[0.12em] text-muted">{part(date, { month: "short" })}</span>
    </div>
  );
}
export const hours = (p: { starts_at: string; ends_at: string }) => `${formatTime(p.starts_at)} to ${formatTime(p.ends_at)}`;

const LOOK: Record<OrderStatus, string> = {
  requested: "bg-butter text-[#6B4F14]",
  confirmed: "bg-mist text-denim",
  picked_up: "bg-sand text-body",
  declined: "bg-transparent text-muted ring-1 ring-inset ring-line-deep",
  cancelled: "bg-transparent text-muted ring-1 ring-inset ring-line-deep",
};
/** A reservation's state, in words. Colour only repeats what the words say. */
export const StatusTag = ({ status, label }: { status: OrderStatus; label: string }) => (
  <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-[13px] font-medium ${LOOK[status]}`}>{label}</span>
);
