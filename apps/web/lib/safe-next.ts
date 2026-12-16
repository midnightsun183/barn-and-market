/** Only ever send people to a page on this site. */
export function safeNext(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || !/^\/(?![/\\])/.test(next) || /[\p{Cc}\\]/u.test(next)) return fallback;
  return next;
}
