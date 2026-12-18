"use server";
import {
  addPickupDate, archiveProduct, cancelReservation, createSeller, deleteAccount, placeReservation, removePickupDate, removeSeller,
  requestClaimReview, requestRemoval, reviewClaim, reviewRemoval, saveProduct, sendContactMessage, setStock, startClaim,
  updateProfile, updateReservation, updateSeller, verifyClaim, type ErrorResult,
} from "@bam/domain";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendWaitingEmail } from "./email.ts";
import { AFTER_SIGN_IN, safeNext } from "./safe-next.ts";
import { clientKey, finishSignIn, getPerson, run, supabase, supabaseAdmin } from "./server.ts";
import { SITE_URL } from "./site.ts";

export interface FormState {
  error?: ErrorResult;
  done?: string;
  values?: Record<string, string>;
  step?: string;
  data?: Record<string, string>;
}
const text = (form: FormData) =>
  Object.fromEntries([...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
const failed = (form: FormData, error: ErrorResult): FormState => ({ error, values: text(form) });
/** Bots fill in every box. People never see this one. */
const isBot = (form: FormData) => Boolean(form.get("company"));
const authError = (message: string): ErrorResult => ({ code: "sign_in_failed", message });

export async function sendCode(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failed(form, { code: "invalid_input", message: "Please check the highlighted fields.", fields: { email: "Please enter your email address." } });
  const { error } = await (await supabase()).auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: `${SITE_URL}/auth/callback` } });
  if (error) {
    console.error(JSON.stringify({ event: "sign_in_code_failed", status: error.status, code: error.code }));
    return failed(form, authError(error.status === 429 ? "We just sent a code. Please wait a minute before asking again." : "We couldn't send the code. Please try again."));
  }
  return { step: "code", data: { email } };
}

export async function checkCode(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "");
  const again = (message: string): FormState => ({ step: "code", data: { email }, error: { ...authError(message), fields: { code: message } } });
  // Supabase codes are 6 to 10 digits (Email OTP Length). Pasted codes can carry spaces.
  const token = String(form.get("code") ?? "").replace(/\D/g, "");
  if (!/^\d{6,10}$/.test(token)) return again("Please enter the code from the email.");
  const { error } = await (await supabase()).auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    console.error(JSON.stringify({ event: "sign_in_code_rejected", status: error.status, code: error.code, digits: token.length }));
    return again(error.status && error.status < 500 ? "That code isn't right, or it has expired." : "We couldn't check the code. Please try again.");
  }
  await finishSignIn(safeNext(form.get("next")));
  return {};
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  (await cookies()).set(AFTER_SIGN_IN.name, next, {
    path: AFTER_SIGN_IN.path, maxAge: AFTER_SIGN_IN.maxAge, httpOnly: true, sameSite: "lax", secure: SITE_URL.startsWith("https:"),
  });
  // Exactly the address on Supabase's Redirect URLs list. Anything else sends people to the Site URL instead.
  const { data, error } = await (await supabase()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${SITE_URL}/auth/callback` } });
  if (error || !data.url) {
    console.error(JSON.stringify({ event: "google_sign_in_failed", stage: "start", status: error?.status, code: error?.code }));
    redirect(`/sign-in?error=1&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}
export async function signOut() {
  await (await supabase()).auth.signOut();
  redirect("/");
}

export async function chooseRole(_: FormState, form: FormData): Promise<FormState> {
  const result = await run(updateProfile, { primaryRole: form.get("role") });
  if (!result.ok) return failed(form, result.error);
  const next = safeNext(form.get("next"));
  redirect(next === "/" && form.get("role") !== "shopper" ? "/sell" : next);
}
export async function saveName(_: FormState, form: FormData): Promise<FormState> {
  const result = await run(updateProfile, { displayName: form.get("displayName") });
  return result.ok ? { done: "Saved.", values: text(form) } : failed(form, result.error);
}
export async function removeAccount(_: FormState, form: FormData): Promise<FormState> {
  const person = await getPerson();
  const result = await run(deleteAccount, { confirm: form.get("confirm") });
  if (!result.ok) return failed(form, result.error);
  if (person) {
    // The nightly job finishes this if it fails now. The profile is already closed.
    const { error } = await supabaseAdmin().auth.admin.deleteUser(person.id).catch((e: unknown) => ({ error: e }));
    if (error) console.error(JSON.stringify({ event: "auth_delete_deferred", user: person.id }));
  }
  await (await supabase()).auth.signOut({ scope: "local" });
  redirect("/?goodbye=1");
}

export async function saveSeller(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  if (input.sellerId) {
    const result = await run(updateSeller, input);
    return result.ok ? { done: "Saved. Your page is up to date.", values: input } : failed(form, result.error);
  }
  const result = await run(createSeller, input);
  if (!result.ok) return failed(form, result.error);
  redirect(`/s/${result.data.slug}?new=1`);
}

export async function removeSellerPage(_: FormState, form: FormData): Promise<FormState> {
  const result = await run(removeSeller, text(form));
  if (!result.ok) return failed(form, result.error);
  redirect("/sell?removed=1");
}

export async function beginClaim(_: FormState, form: FormData): Promise<FormState> {
  const result = await run(startClaim, { sellerId: form.get("sellerId") });
  if (result.ok) after(sendWaitingEmail);
  if (!result.ok) return failed(form, result.error);
  const d = result.data;
  return { step: d.next, data: d.next === "enter_code" ? { claimId: d.claimId, sentTo: d.sentTo } : {} };
}
export async function enterClaimCode(previous: FormState, form: FormData): Promise<FormState> {
  const result = await run(verifyClaim, { claimId: form.get("claimId"), code: form.get("code") });
  if (!result.ok) return { ...previous, step: "enter_code", data: text(form), error: result.error };
  redirect(`/sell/${result.data.sellerId}?claimed=1`);
}
export async function askForReview(_: FormState, form: FormData): Promise<FormState> {
  const result = await run(requestClaimReview, text(form));
  if (result.ok) after(sendWaitingEmail);
  return result.ok ? { step: "in_review" } : { ...failed(form, result.error), step: "needs_review" };
}
export async function askForRemoval(_: FormState, form: FormData): Promise<FormState> {
  const done = "Thank you. We'll look at this and email you.";
  if (isBot(form)) return { done };
  const result = await run(requestRemoval, { ...text(form), clientKey: await clientKey() });
  if (result.ok) after(sendWaitingEmail);
  return result.ok ? { done } : failed(form, result.error);
}
export async function contact(_: FormState, form: FormData): Promise<FormState> {
  const done = "Thank you. We've got your message and will reply by email.";
  if (isBot(form)) return { done };
  const result = await run(sendContactMessage, { ...text(form), clientKey: await clientKey() });
  if (result.ok) after(sendWaitingEmail);
  return result.ok ? { done } : failed(form, result.error);
}
export async function decide(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(input.claimId ? reviewClaim : reviewRemoval, input);
  if (result.ok) after(sendWaitingEmail);
  return result.ok ? { done: "Decided. They'll get an email." } : failed(form, result.error);
}

// Products, pickup times and reservations ------------------------------------------

/** Rows named like "quantity.<id>" become [{ productId, quantity }]. Blank counts as 0. */
function rows(form: FormData, prefix: string, field: string, extra?: string) {
  return [...form.keys()]
    .filter((k) => k.startsWith(`${prefix}.`))
    .map((k) => {
      const productId = k.slice(prefix.length + 1);
      const row: Record<string, unknown> = { productId, [field]: Number(String(form.get(k) ?? "").trim() || 0) };
      if (extra) {
        const was = form.get(`${extra}.${productId}`);
        if (typeof was === "string" && was !== "") row[extra] = Number(was);
      }
      return row;
    });
}

export async function saveProductAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(saveProduct, { ...input, productId: input.productId || undefined });
  if (!result.ok) return failed(form, result.error);
  redirect(`/sell/${input.sellerId}/products?saved=${input.productId ? "edited" : "added"}`);
}
export async function archiveProductAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(archiveProduct, input);
  if (!result.ok) return failed(form, result.error);
  redirect(`/sell/${input.sellerId}/products?saved=removed`);
}
export async function addPickupDateAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(addPickupDate, { ...input, atFarm: form.get("atFarm") === "on" });
  if (!result.ok) return failed(form, result.error);
  redirect(`/sell/${input.sellerId}/pickups/${result.data.id}?added=1`);
}
export async function removePickupDateAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(removePickupDate, input);
  if (!result.ok) return failed(form, result.error);
  redirect(`/sell/${input.sellerId}/pickups?removed=1`);
}
export async function saveStockAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(setStock, { sellerId: input.sellerId, pickupDateId: input.pickupDateId, items: rows(form, "available", "available", "was") });
  if (!result.ok) return failed(form, result.error);
  revalidatePath(`/sell/${input.sellerId}/pickups/${input.pickupDateId}`);
  return { done: result.data.changed === 0 ? "Nothing changed." : "Saved. Shoppers see the new numbers now." };
}
export async function updateReservationAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(updateReservation, input);
  if (result.ok) after(sendWaitingEmail);
  revalidatePath(`/sell/${input.sellerId}/pickups/${input.pickupDateId}`);
  return result.ok ? {} : failed(form, result.error);
}

export async function reserveAction(_: FormState, form: FormData): Promise<FormState> {
  const input = text(form);
  const result = await run(placeReservation, {
    orderId: input.orderId, pickupDateId: input.pickupDateId, shopperName: input.shopperName, note: input.note, items: rows(form, "quantity", "quantity"),
  });
  if (!result.ok) return failed(form, result.error);
  after(sendWaitingEmail);
  redirect(`/orders/${result.data.orderId}?new=1`);
}
export async function cancelReservationAction(_: FormState, form: FormData): Promise<FormState> {
  const orderId = String(form.get("orderId") ?? "");
  const result = await run(cancelReservation, { orderId });
  if (!result.ok) return failed(form, result.error);
  after(sendWaitingEmail);
  redirect(`/orders/${orderId}?cancelled=1`);
}
