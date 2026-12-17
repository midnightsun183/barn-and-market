/**
 * Where to go after Google sign-in. Supabase only returns people to an address on its
 * Redirect URLs list, matched as a whole, so `?next=` can't ride on /auth/callback.
 */
export const AFTER_SIGN_IN = { name: "after_sign_in", path: "/auth/callback", maxAge: 600 } as const;

/** Only ever send people to a page on this site. */
export function safeNext(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || !/^\/(?![/\\])/.test(next) || /[\p{Cc}\\]/u.test(next)) return fallback;
  return next;
}
