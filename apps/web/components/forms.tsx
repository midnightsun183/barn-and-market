"use client";
import { formatCents, formatPrice, KIND_LABEL, KINDS, STATES, UNIT_LABEL, UNITS, unitLabel } from "@bam/domain/rules";
import Link from "next/link";
import { createContext, useActionState, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import * as act from "@/lib/actions";
import type { FormState } from "@/lib/actions";
import { Section } from "./page";

const State = createContext<{ state: FormState; pending: boolean; dirty: boolean }>({ state: {}, pending: false, dirty: false });

/**
 * One form: shows what went wrong, keeps what was typed and blocks a double click.
 * With `track`, it also remembers unsaved typing and warns before the page is left.
 */
function Form({ action, start = {}, track = false, className = "flex flex-col gap-5", children }: {
  action: (s: FormState, f: FormData) => Promise<FormState>; start?: FormState; track?: boolean; className?: string;
  children: ReactNode | ((s: FormState) => ReactNode);
}) {
  const [state, submit, pending] = useActionState(action, start);
  // The result that was on screen when the person last typed. A newer successful save means it's all saved.
  const [editedIn, setEditedIn] = useState<FormState | null>(null);
  const dirty = editedIn !== null && (editedIn === state || !state.done);
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.error || state.done) message.current?.focus();
  }, [state]);
  useEffect(() => {
    if (!track || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [track, dirty]);
  return (
    <State value={{ state, pending, dirty }}>
      <form action={submit} noValidate className={className} onInput={track ? () => setEditedIn(state) : undefined}>
        {(state.error || state.done) && (
          <div ref={message} tabIndex={-1} role={state.error ? "alert" : "status"} className={`rounded-sm border px-4 py-3 text-[15px] leading-relaxed outline-none ${state.error ? "border-rust bg-[#F9E9E0] text-rust" : "border-mist-line bg-mist text-denim"}`}>
            {state.error?.message ?? state.done}
            {state.error?.code === "session_expired" && <> <Link href="/sign-in" className="link">Sign in</Link></>}
          </div>
        )}
        {typeof children === "function" ? children(state) : children}
      </form>
    </State>
  );
}
function Field({ name, label, hint, value = "", as = "input", counter = false, children, ...rest }: {
  name: string; label: string; hint?: ReactNode; value?: string; as?: "input" | "textarea" | "select"; counter?: boolean; children?: ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "name">) {
  const { state } = useContext(State);
  const error = state.error?.fields?.[name];
  const current = state.values?.[name] ?? value;
  const [length, setLength] = useState(current.length);
  const max = rest.maxLength;
  const showCount = counter && max !== undefined;
  const props = {
    id: name, name, defaultValue: current, className: "field",
    "aria-invalid": Boolean(error), "aria-describedby": [hint && `${name}-hint`, error && `${name}-error`, showCount && `${name}-count`].filter(Boolean).join(" ") || undefined,
    onInput: showCount ? (e: React.FormEvent<HTMLElement>) => setLength((e.currentTarget as HTMLInputElement).value.length) : undefined,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-medium">{label}</label>
      {hint && <p id={`${name}-hint`} className="text-sm leading-normal text-muted">{hint}</p>}
      {as === "input" ? <input {...props} {...rest} /> : as === "textarea" ? <textarea {...props} rows={5} maxLength={max} className="field min-h-32 leading-relaxed" /> : <select key={current} {...props}>{children}</select>}
      <div className="flex items-start justify-between gap-4 empty:hidden">
        {error && <p id={`${name}-error`} className="text-sm text-rust">{error}</p>}
        {showCount && (
          <p id={`${name}-count`} className={`ml-auto flex-none text-[13px] tabular-nums ${max - length < Math.min(50, max / 10) ? "text-rust" : "text-muted"}`} aria-live="polite" aria-atomic="true">
            <span className="sr-only">Characters used: </span>{length.toLocaleString()} / {max.toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );
}
function Choices({ name, legend, options, value }: { name: string; legend: string; value?: string; options: { value: string; label: string; hint?: string }[] }) {
  const { state } = useContext(State);
  const error = state.error?.fields?.[name];
  const current = state.values?.[name] ?? value;
  return (
    <fieldset key={current} className="flex flex-col gap-2.5" aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-2 text-[15px] font-medium">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex cursor-pointer gap-3 rounded-sm border border-line-deep bg-card p-4 transition-colors hover:border-ink/50 has-checked:border-ink has-checked:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-denim">
          <input type="radio" name={name} value={o.value} defaultChecked={current === o.value} className="mt-1 size-4 flex-none accent-[#2B2622] focus-visible:outline-none" />
          <span>
            <span className="block font-medium">{o.label}</span>
            {o.hint && <span className="mt-0.5 block text-sm leading-normal text-muted">{o.hint}</span>}
          </span>
        </label>
      ))}
      {error && <p id={`${name}-error`} className="text-sm text-rust">{error}</p>}
    </fieldset>
  );
}
type Look = "dark" | "line" | "danger";
const LOOK: Record<Look, string> = { dark: "btn-dark", line: "btn-line", danger: "btn-danger" };
function Submit({ children, line, look = line ? "line" : "dark", busy = "One moment…", full = true, wide = false, ...rest }: {
  children: ReactNode; line?: boolean; look?: Look; busy?: string; full?: boolean; wide?: boolean; name?: string; value?: string;
}) {
  const { pending } = useContext(State);
  const width = wide ? "w-full" : `self-start ${full ? "max-md:w-full" : ""}`;
  return <button type="submit" disabled={pending} aria-disabled={pending} className={`${LOOK[look]} ${width}`} {...rest}>{pending ? busy : children}</button>;
}
/**
 * The save button's row. It stays in view on a desktop; on a phone it only follows
 * the screen once there's something to save, sitting just above the Buy/Sell bar.
 */
function SaveBar({ children }: { children: ReactNode }) {
  const { dirty } = useContext(State);
  return (
    <div className={`${dirty ? "max-md:sticky" : ""} bottom-[calc(73px+env(safe-area-inset-bottom))] z-[5] -mx-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur-sm md:sticky md:bottom-0 md:mx-0 md:px-0 md:py-6`}>
      {children}
    </div>
  );
}
/** Says whether what's on screen has been saved, next to the save button. */
function SaveStatus() {
  const { state, pending, dirty } = useContext(State);
  const text = pending ? "Saving…" : dirty ? "You have unsaved changes." : state.done ? "All changes saved." : "";
  return <p aria-live="polite" className={`text-sm ${dirty && !pending ? "text-clay" : "text-muted"}`}>{text}</p>;
}
const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />;
/** People never see this box. Bots fill it in. */
const Trap = () => (
  <div className="absolute -left-[9999px]" aria-hidden="true">
    <label>Company <input name="company" tabIndex={-1} autoComplete="off" /></label>
  </div>
);

export function SignInForm({ next, failed }: { next: string; failed: boolean }) {
  const step = (s: FormState, f: FormData) => (f.get("step") === "code" ? act.checkCode(s, f) : act.sendCode(s, f));
  return (
    <Form action={step} start={failed ? { error: { code: "sign_in_failed", message: "We couldn't sign you in. Please try again." } } : {}}>
      {(s) =>
        s.step === "code" ? (
          <>
            <p className="text-[15px] leading-normal">We sent a sign-in code to <strong>{s.data?.email}</strong>.</p>
            <Hidden name="step" value="code" /><Hidden name="next" value={next} /><Hidden name="email" value={s.data?.email ?? ""} />
            {/* No maxLength: Supabase codes can be up to 10 digits, and a cap silently cut pasted codes short. */}
            <Field key="code" name="code" label="Your code" inputMode="numeric" autoComplete="one-time-code" autoFocus />
            <Submit>Sign in</Submit>
            <p className="text-sm text-muted">No email? Check your spam folder, or <a href={`/sign-in?next=${encodeURIComponent(next)}`} className="link">start again</a>.</p>
          </>
        ) : (
          <>
            <Field key="email" name="email" label="Email" type="email" autoComplete="email" hint="We'll email you a code. There's no password to remember." />
            <Submit>Email me a code</Submit>
          </>
        )
      }
    </Form>
  );
}

export const WelcomeForm = ({ next }: { next: string }) => (
  <Form action={act.chooseRole}>
    <Hidden name="next" value={next} />
    <Choices name="role" legend="What brings you here?" options={[
      { value: "shopper", label: "I want to find local food" },
      { value: "grower", label: "I run a farm, stand, CSA or market" },
      { value: "gardener", label: "I grow food at home" },
      { value: "business", label: "I buy for a store or kitchen" },
    ]} />
    <Submit>Continue</Submit>
  </Form>
);
export const NameForm = ({ name }: { name: string }) => (
  <Form action={act.saveName} track>
    <Field name="displayName" label="Your name" hint="Farms see this when you reserve or message them." value={name} autoComplete="name" maxLength={80} />
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <Submit busy="Saving…">Save name</Submit>
      <SaveStatus />
    </div>
  </Form>
);

/** A button that opens a native dialog. Escape, the backdrop and Cancel all close it. */
export function ConfirmDialog({ trigger, title, look = "danger", children }: { trigger: string; title: string; look?: "danger" | "line"; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={`${look === "line" ? "btn-line" : "btn-danger-line"} self-start max-md:w-full`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{trigger}</button>
      <dialog ref={dialog} className="dialog" aria-labelledby={titleId} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <h2 id={titleId} className="disp text-[26px]">{title}</h2>
        <div className="mt-3">{children}</div>
        <form method="dialog" className="mt-3"><button className="btn-line w-full">Cancel, keep it</button></form>
      </dialog>
    </>
  );
}

export const DeleteForm = () => (
  <Form action={act.removeAccount}>
    <Field name="confirm" label="Type DELETE to confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
    <Submit look="danger" busy="Deleting…" wide>Delete my account</Submit>
  </Form>
);
export const RemoveSellerForm = ({ sellerId, name }: { sellerId: string; name: string }) => (
  <Form action={act.removeSellerPage}>
    <Hidden name="sellerId" value={sellerId} />
    <Field name="confirm" label={`Type ${name} to confirm`} autoComplete="off" spellCheck={false} />
    <Submit look="danger" busy="Removing…" wide>Remove this page</Submit>
  </Form>
);

export interface SellerValues {
  id: string; kind: string; name: string; description: string; offerings: string; website_url: string | null;
  town: string; state: string; address: string | null; visibility: string; payment_note: string;
}
export function SellerForm({ seller, kind }: { seller?: SellerValues; kind?: string }) {
  return (
    <Form action={act.saveSeller} track={Boolean(seller)} className="flex flex-col">
      {seller ? <Hidden name="sellerId" value={seller.id} /> : (
        <Section title="What kind of place" lead="This decides where you show up in search and how your address is handled.">
          <Choices name="kind" legend="What are you listing?" value={kind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k], hint: KIND_HINT[k] }))} />
        </Section>
      )}
      <Section title="About you" lead="What shoppers read first. Plain words work best: what you grow, how, and when.">
        <Field name="name" label="Name" value={seller?.name} maxLength={120} autoComplete="organization" />
        <Field as="textarea" name="description" label="About" hint="Who you are and how you grow." value={seller?.description} maxLength={2000} counter />
        <Field name="offerings" label="What you offer" hint="Separate items with commas, such as eggs, sweet corn, raw honey. These words are what people search for." value={seller?.offerings} maxLength={500} counter />
        <Field name="website" label="Website (optional)" hint="Or a Facebook or Instagram page. Leave it empty if you don't have one." type="url" inputMode="url" autoCapitalize="none" autoComplete="url" spellCheck={false} value={seller?.website_url ?? ""} />
      </Section>
      <Section title="Where you are" lead="Your town is always shown so people know you're nearby. You choose whether anyone sees more than that.">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]">
          <Field name="town" label="Town" value={seller?.town} autoComplete="address-level2" />
          <Field as="select" name="state" label="State" value={seller?.state}>
            <option value="">Choose a state</option>
            {Object.entries(STATES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </Field>
        </div>
        <Field name="address" label="Street address (optional)" hint="Kept private unless you choose otherwise below." value={seller?.address ?? ""} autoComplete="street-address" />
        <Choices name="visibility" legend="Who can see your street address?" value={seller?.visibility ?? "area"} options={[
          { value: "area", label: "Nobody. Show my town only", hint: "A good choice if you live where you grow." },
          { value: "on_acceptance", label: "Only people whose reservation I accept", hint: "Shoppers see it after you confirm their reservation, for pickups at your place." },
          { value: "exact", label: "Everyone", hint: "For a stand or market people can walk up to. Markets always show their address. Backyard gardens never do." },
        ]} />
      </Section>
      <Section title="Getting paid" lead="Shoppers pay you directly at pickup. We don't handle the money.">
        <Field as="textarea" name="paymentNote" label="How people pay you" hint="Shoppers see this after you confirm their reservation. For example: Cash or Venmo @miller-farm." value={seller?.payment_note} maxLength={300} counter />
      </Section>
      <SaveBar>
        <Submit busy={seller ? "Saving…" : "Creating…"} full={false}>{seller ? "Save changes" : "Create page"}</Submit>
        {seller ? <SaveStatus /> : <p className="text-sm text-muted">You can change any of this later.</p>}
      </SaveBar>
    </Form>
  );
}
const KIND_HINT: Record<(typeof KINDS)[number], string> = {
  farm: "Land you farm, big or small.",
  stand: "A roadside or farmyard stand.",
  csa: "Members sign up for a share of the season.",
  market: "A farmers market with several sellers.",
  gardener: "Extra from a home garden. Your address is never shown.",
  restaurant_store: "A shop or kitchen that sells local food.",
};

export function ClaimForm({ sellerId, farm }: { sellerId: string; farm: string }) {
  const step = (s: FormState, f: FormData) => {
    const which = f.get("step");
    return which === "code" ? act.enterClaimCode(s, f) : which === "review" ? act.askForReview(s, f) : act.beginClaim(s, f);
  };
  return (
    <Form action={step}>
      {(s) => {
        if (s.step === "in_review") return <p className="rounded-sm bg-mist p-4 leading-relaxed">Thank you. Our team will look at your claim for {farm} and email you.</p>;
        if (s.step === "enter_code")
          return (
            <>
              <Hidden name="step" value="code" /><Hidden name="claimId" value={s.data?.claimId ?? ""} /><Hidden name="sentTo" value={s.data?.sentTo ?? ""} />
              <p className="leading-relaxed">We sent a code to the farm's address on record, <strong>{s.data?.sentTo}</strong>. It works for 30 minutes.</p>
              <Field key="code" name="code" label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
              <Submit>Claim this farm</Submit>
              <p className="text-sm text-muted">Can't open that inbox? <Link href="?review=1" className="link">Ask our team instead</Link>.</p>
            </>
          );
        if (s.step === "needs_review") return <Review sellerId={sellerId} />;
        return (
          <>
            <Hidden name="sellerId" value={sellerId} />
            <p className="leading-relaxed">We'll send a code to the email address on the farm's public record. Enter it here to take over the page.</p>
            <Submit>Send the code</Submit>
            <p className="text-sm text-muted">Address out of date? <Link href="?review=1" className="link">Ask our team instead</Link>.</p>
          </>
        );
      }}
    </Form>
  );
}
const Review = ({ sellerId }: { sellerId: string }) => (
  <>
    <Hidden name="step" value="review" /><Hidden name="sellerId" value={sellerId} />
    <p className="leading-relaxed">We can't confirm this one with a code, so a person on our team will check it.</p>
    <Field as="textarea" name="evidence" label="How are you connected to this farm?" hint="Tell us your role and a public phone number or website where we can confirm it." maxLength={1000} />
    <Submit>Send to our team</Submit>
  </>
);
export const ReviewForm = ({ sellerId }: { sellerId: string }) => (
  <Form action={act.askForReview}>
    {(s) => (s.step === "in_review" ? <p className="rounded-sm bg-mist p-4 leading-relaxed">Thank you. Our team will look at your claim and email you.</p> : <Review sellerId={sellerId} />)}
  </Form>
);

export const RemovalForm = ({ sellerId }: { sellerId: string }) => (
  <Form action={act.askForRemoval}>
    {(s) => !s.done && (
      <>
        <Hidden name="sellerId" value={sellerId} /><Trap />
        <Field name="email" label="Your email" type="email" autoComplete="email" hint="We'll tell you what we decide." />
        <Field as="textarea" name="reason" label="Anything we should know? (optional)" maxLength={1000} />
        <Submit>Ask to remove this page</Submit>
      </>
    )}
  </Form>
);
export const ContactForm = ({ email }: { email: string }) => (
  <Form action={act.contact}>
    {(s) => !s.done && (
      <>
        <Trap />
        <Field name="email" label="Your email" type="email" autoComplete="email" value={email} />
        <Field as="textarea" name="message" label="Message" maxLength={3000} />
        <Submit>Send</Submit>
      </>
    )}
  </Form>
);
export const DecideForm = ({ idName, id }: { idName: "claimId" | "requestId"; id: string }) => (
  <Form action={act.decide}>
    {(s) => !s.done && (
      <div className="flex flex-col gap-3">
        <Hidden name={idName} value={id} />
        <label className="text-sm font-medium">Why? (kept in the log)<input name="reason" defaultValue={s.values?.reason} maxLength={500} className="field mt-1" /></label>
        <div className="flex gap-3">
          <Submit name="decision" value="approve">Approve</Submit>
          <Submit line name="decision" value="reject">Reject</Submit>
        </div>
      </div>
    )}
  </Form>
);

// Products, pickup times and reservations ------------------------------------------

export interface ProductValues { id: string; name: string; unit: string; price_cents: number; description: string }
export function ProductForm({ sellerId, product }: { sellerId: string; product?: ProductValues }) {
  return (
    <Form action={act.saveProductAction} track={Boolean(product)}>
      <Hidden name="sellerId" value={sellerId} />
      {product && <Hidden name="productId" value={product.id} />}
      <Field name="name" label="Name" hint="What shoppers look for, like Eggs or Wildflower honey." value={product?.name} maxLength={80} autoComplete="off" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="price" label="Price" hint="In dollars, for one unit." value={product ? (product.price_cents / 100).toFixed(2) : ""} inputMode="decimal" autoComplete="off" placeholder="6.00" />
        <Field as="select" name="unit" label="Sold by the" value={product?.unit ?? "each"}>
          {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABEL[u]}</option>)}
        </Field>
      </div>
      <Field as="textarea" name="description" label="Description (optional)" hint="Variety, size, how it's grown. The first line shows in lists." value={product?.description} maxLength={500} counter />
      <Submit busy="Saving…">{product ? "Save" : "Add product"}</Submit>
    </Form>
  );
}
export const ArchiveProductForm = ({ sellerId, productId }: { sellerId: string; productId: string }) => (
  <Form action={act.archiveProductAction}>
    <Hidden name="sellerId" value={sellerId} /><Hidden name="productId" value={productId} />
    <Submit look="line" busy="Removing…">Remove this product</Submit>
  </Form>
);

function Checkbox({ name, label, hint, checked }: { name: string; label: string; hint?: string; checked: boolean }) {
  const { state } = useContext(State);
  const current = state.values ? state.values[name] === "on" : checked;
  return (
    <label key={String(current)} className="flex cursor-pointer gap-3 rounded-sm border border-line-deep bg-card p-4 transition-colors hover:border-ink/50 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-denim">
      <input type="checkbox" name={name} defaultChecked={current} className="mt-1 size-4 flex-none accent-[#2B2622] focus-visible:outline-none" />
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm leading-normal text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function PickupDateForm({ sellerId, today, lastDay, hidesAddress }: { sellerId: string; today: string; lastDay: string; hidesAddress: boolean }) {
  return (
    <Form action={act.addPickupDateAction}>
      <Hidden name="sellerId" value={sellerId} />
      <Field name="date" label="Date" type="date" min={today} max={lastDay} value={today} />
      <div className="grid grid-cols-2 gap-5">
        <Field name="startsAt" label="Starts" type="time" value="09:00" step={900} />
        <Field name="endsAt" label="Ends" type="time" value="12:00" step={900} />
      </div>
      <Field name="whereNote" label="Where" hint="Where shoppers collect, like 'Farm stand at the end of our drive' or 'Ithaca Farmers Market, booth 12'." value="At the farm" maxLength={200} />
      <Checkbox name="atFarm" checked label="This pickup is at my address"
        hint={hidesAddress ? "Shoppers see your street address once you confirm. Untick it for a market or drop-off, so they never do." : "Untick it for a market or drop-off."} />
      <Submit busy="Adding…">Add pickup time</Submit>
    </Form>
  );
}
export const RemovePickupForm = ({ sellerId, pickupDateId }: { sellerId: string; pickupDateId: string }) => (
  <Form action={act.removePickupDateAction}>
    <Hidden name="sellerId" value={sellerId} /><Hidden name="pickupDateId" value={pickupDateId} />
    <Submit look="line" busy="Removing…">Remove this pickup time</Submit>
  </Form>
);

export interface StockRow { id: string; name: string; unit: string; available: number; reserved: number }
export function StockForm({ sellerId, pickupDateId, rows }: { sellerId: string; pickupDateId: string; rows: StockRow[] }) {
  return (
    <Form action={act.saveStockAction} track>
      <Hidden name="sellerId" value={sellerId} /><Hidden name="pickupDateId" value={pickupDateId} />
      <ul className="border-b border-line">
        {rows.map((r) => <StockLine key={`${r.id}:${r.available}`} row={r} />)}
      </ul>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Submit busy="Saving…">Save quantities</Submit>
        <SaveStatus />
      </div>
    </Form>
  );
}
function StockLine({ row: r }: { row: StockRow }) {
  const { state } = useContext(State);
  const name = `available.${r.id}`;
  const error = state.error?.fields?.[name];
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-x-4 gap-y-1 border-t border-line py-3.5">
      <label htmlFor={name} className="min-w-0">
        <span className="block font-medium break-words">{r.name} <span className="font-normal text-muted">· {unitLabel(r.unit)}</span></span>
        <span className="block text-sm text-muted">{r.reserved > 0 ? `${r.reserved} reserved so far` : "None reserved yet"}</span>
      </label>
      <Hidden name={`was.${r.id}`} value={String(r.available)} />
      <input id={name} name={name} type="number" inputMode="numeric" min={0} max={9999} defaultValue={state.values?.[name] ?? String(r.available)}
        aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} className="field text-right tabular-nums" />
      {error && <p id={`${name}-error`} className="col-span-2 text-sm text-rust">{error}</p>}
    </li>
  );
}

/** One button that moves a reservation. Decline and cancel ask first: the shopper gets an email and it can't be undone. */
export function ReservationAction({ sellerId, pickupDateId, orderId, to, label, look, ask }: {
  sellerId: string; pickupDateId: string; orderId: string; to: string; label: string; look: Look; ask?: { title: string; body: string };
}) {
  const form = (
    <Form action={act.updateReservationAction} className="flex flex-col gap-3">
      <Hidden name="sellerId" value={sellerId} /><Hidden name="pickupDateId" value={pickupDateId} />
      <Hidden name="orderId" value={orderId} /><Hidden name="to" value={to} />
      {ask && <p className="leading-relaxed text-body">{ask.body}</p>}
      <Submit look={ask ? "danger" : look} busy="One moment…" wide={Boolean(ask)}>{label}</Submit>
    </Form>
  );
  return ask ? <ConfirmDialog trigger={label} title={ask.title} look="line">{form}</ConfirmDialog> : form;
}

export interface ReserveProduct { id: string; name: string; unit: string; price_cents: number; description: string; available: number }
export function ReserveForm({ orderId, pickupDateId, products, name, payLine }: {
  orderId: string; pickupDateId: string; products: ReserveProduct[]; name: string; payLine: string;
}) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const total = products.reduce((sum, p) => sum + p.price_cents * (qty[p.id] ?? 0), 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  return (
    <Form action={act.reserveAction} className="flex flex-col gap-7">
      {(s) => (
        <>
          <Hidden name="orderId" value={orderId} /><Hidden name="pickupDateId" value={pickupDateId} />
          <fieldset className="flex flex-col">
            <legend className="mb-1 text-[15px] font-medium">What you&rsquo;d like</legend>
            {s.error?.fields?.form && <p className="mb-2 text-sm text-rust">{s.error.fields.form}</p>}
            <ul className="border-b border-line">
              {products.map((p) => (
                <QuantityLine key={p.id} product={p} start={Number(s.values?.[`quantity.${p.id}`] ?? 0)} onChange={(n) => setQty((q) => ({ ...q, [p.id]: n }))} />
              ))}
            </ul>
          </fieldset>
          <Field name="shopperName" label="Your name" hint="So the farm knows who's picking up." value={name} maxLength={80} autoComplete="name" />
          <Field as="textarea" name="note" label="Note (optional)" hint="Anything the farm should know, like a phone number for pickup day." maxLength={500} counter />
          <div className="sticky bottom-[calc(73px+env(safe-area-inset-bottom))] z-[5] -mx-5 flex flex-col gap-3 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur-sm md:static md:mx-0 md:px-0">
            <p className="flex items-baseline justify-between gap-4" aria-live="polite">
              <span className="text-[15px] text-body">{count === 0 ? "Nothing chosen yet" : `${count} item${count === 1 ? "" : "s"}`}</span>
              <span className="disp text-2xl tabular-nums">{formatCents(total)}</span>
            </p>
            <p className="text-sm leading-normal text-muted">{payLine}</p>
            <Submit busy="Reserving…" wide>Reserve</Submit>
          </div>
        </>
      )}
    </Form>
  );
}
function QuantityLine({ product: p, start, onChange }: { product: ReserveProduct; start: number; onChange: (n: number) => void }) {
  const { state } = useContext(State);
  const name = `quantity.${p.id}`;
  const error = state.error?.fields?.[name];
  const [n, setN] = useState(Math.min(start, p.available));
  useEffect(() => onChange(n), [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (v: number) => setN(Math.max(0, Math.min(p.available, Number.isFinite(v) ? Math.trunc(v) : 0)));
  const step = "flex size-11 flex-none items-center justify-center rounded-sm border border-line-deep bg-card text-lg leading-none transition-colors hover:border-ink disabled:cursor-default disabled:opacity-40";
  return (
    <li className="flex flex-col gap-1.5 border-t border-line py-4">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={name} className="min-w-0">
          <span className="block font-medium break-words">{p.name}</span>
          <span className="block text-sm text-muted tabular-nums">{formatPrice(p.price_cents, p.unit)} · {p.available} left</span>
        </label>
        <div className="flex flex-none items-center gap-1.5">
          <button type="button" className={step} onClick={() => set(n - 1)} disabled={n === 0} aria-label={`One fewer ${p.name}`}>&minus;</button>
          <input id={name} name={name} type="number" inputMode="numeric" min={0} max={p.available} value={n} onChange={(e) => set(Number(e.target.value))}
            aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} className="field w-14 px-1 text-center tabular-nums" />
          <button type="button" className={step} onClick={() => set(n + 1)} disabled={n >= p.available} aria-label={`One more ${p.name}`}>+</button>
        </div>
      </div>
      {p.description && <p className="text-sm leading-normal text-body">{p.description}</p>}
      {error && <p id={`${name}-error`} className="text-sm text-rust">{error}</p>}
    </li>
  );
}

export const CancelReservationForm = ({ orderId }: { orderId: string }) => (
  <Form action={act.cancelReservationAction}>
    <Hidden name="orderId" value={orderId} />
    <Submit look="danger" busy="Cancelling…" wide>Cancel reservation</Submit>
  </Form>
);
