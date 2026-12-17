"use client";
import { KIND_LABEL, KINDS } from "@bam/domain/rules";
import { STATES } from "@bam/domain/rules";
import Link from "next/link";
import { createContext, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import * as act from "@/lib/actions";
import type { FormState } from "@/lib/actions";

const State = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/** One form: shows what went wrong, keeps what was typed and blocks a double click. */
function Form({ action, start = {}, children }: { action: (s: FormState, f: FormData) => Promise<FormState>; start?: FormState; children: ReactNode | ((s: FormState) => ReactNode) }) {
  const [state, submit, pending] = useActionState(action, start);
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.error || state.done) message.current?.focus();
  }, [state]);
  return (
    <State value={{ state, pending }}>
      <form action={submit} noValidate className="flex flex-col gap-5">
        {(state.error || state.done) && (
          <div ref={message} tabIndex={-1} role={state.error ? "alert" : "status"} className={`rounded-sm border px-4 py-3 text-[15px] outline-none ${state.error ? "border-rust bg-[#F9E9E0] text-rust" : "border-mist-line bg-mist text-denim"}`}>
            {state.error?.message ?? state.done}
            {state.error?.code === "session_expired" && <> <Link href="/sign-in" className="link">Sign in</Link></>}
          </div>
        )}
        {typeof children === "function" ? children(state) : children}
      </form>
    </State>
  );
}
function Field({ name, label, hint, value = "", as = "input", children, ...rest }: { name: string; label: string; hint?: string; value?: string; as?: "input" | "textarea" | "select"; children?: ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "name">) {
  const { state } = useContext(State);
  const error = state.error?.fields?.[name];
  const current = state.values?.[name] ?? value;
  const props = {
    id: name, name, defaultValue: current, className: "field",
    "aria-invalid": Boolean(error), "aria-describedby": [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-medium">{label}</label>
      {hint && <p id={`${name}-hint`} className="text-sm leading-normal text-muted">{hint}</p>}
      {as === "input" ? <input {...props} {...rest} /> : as === "textarea" ? <textarea {...props} rows={4} maxLength={rest.maxLength} /> : <select key={current} {...props}>{children}</select>}
      {error && <p id={`${name}-error`} className="text-sm text-rust">{error}</p>}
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
        <label key={o.value} className="flex cursor-pointer gap-3 rounded-sm border border-line-deep bg-card p-4 has-checked:border-ink has-checked:bg-sand">
          <input type="radio" name={name} value={o.value} defaultChecked={current === o.value} className="mt-1 size-4 flex-none accent-[#2B2622]" />
          <span>
            <span className="block font-medium">{o.label}</span>
            {o.hint && <span className="text-sm leading-normal text-muted">{o.hint}</span>}
          </span>
        </label>
      ))}
      {error && <p id={`${name}-error`} className="text-sm text-rust">{error}</p>}
    </fieldset>
  );
}
function Submit({ children, line, ...rest }: { children: ReactNode; line?: boolean; name?: string; value?: string }) {
  const { pending } = useContext(State);
  return <button type="submit" disabled={pending} className={`${line ? "btn-line" : "btn-dark"} self-start max-md:w-full`} {...rest}>{pending ? "One moment…" : children}</button>;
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
  <Form action={act.saveName}>
    <Field name="displayName" label="Your name" value={name} autoComplete="name" maxLength={80} />
    <Submit>Save</Submit>
  </Form>
);
export const DeleteForm = () => (
  <Form action={act.removeAccount}>
    <Field name="confirm" label="Type DELETE to confirm" autoComplete="off" autoCapitalize="characters" />
    <Submit line>Delete my account</Submit>
  </Form>
);

export interface SellerValues {
  id: string; kind: string; name: string; description: string; offerings: string; website_url: string | null;
  town: string; state: string; address: string | null; visibility: string;
}
export function SellerForm({ seller, kind }: { seller?: SellerValues; kind?: string }) {
  return (
    <Form action={act.saveSeller}>
      {seller ? <Hidden name="sellerId" value={seller.id} /> : (
        <Choices name="kind" legend="What are you listing?" value={kind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
      )}
      <Field name="name" label="Name" value={seller?.name} maxLength={120} />
      <Field as="textarea" name="description" label="About" hint="Who you are and how you grow." value={seller?.description} maxLength={2000} />
      <Field name="offerings" label="What you offer" hint="Such as eggs, sweet corn, raw honey. People can search for these." value={seller?.offerings} maxLength={500} />
      <Field name="website" label="Website (optional)" inputMode="url" autoCapitalize="none" value={seller?.website_url ?? ""} />
      <div className="grid gap-5 md:grid-cols-2">
        <Field name="town" label="Town" value={seller?.town} autoComplete="address-level2" />
        <Field as="select" name="state" label="State" value={seller?.state}>
          <option value="">Choose a state</option>
          {Object.entries(STATES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </Field>
      </div>
      <Field name="address" label="Street address (optional)" hint="You decide below who can see it." value={seller?.address ?? ""} autoComplete="street-address" />
      <Choices name="visibility" legend="Who can see your address?" value={seller?.visibility ?? "area"} options={[
        { value: "area", label: "Nobody. Show my town only", hint: "A good choice if you live where you grow." },
        { value: "on_acceptance", label: "Only people whose reservation I accept", hint: "Reservations are coming later. Until then, we show your town only." },
        { value: "exact", label: "Everyone", hint: "For a stand or market people can walk up to. Markets always show their address. Backyard gardens never do." },
      ]} />
      <Submit>{seller ? "Save changes" : "Create page"}</Submit>
    </Form>
  );
}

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
