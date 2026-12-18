# Security review log

## 2026-12-18: code review of the Release 2 changes (reservations)

**Scope:** uncommitted changes and untracked files against HEAD (`026eded`):

- the new migration `20261217000001_reservations.sql`;
- the commands `reservations.ts` and `shop.ts`;
- the queries in `queries/shop.ts`, and changes to `sellers.ts`, `removals.ts` and `accounts.ts`;
- the server actions in `apps/web/lib/actions.ts`;
- the new pages under `/orders`, `/s/[slug]/reserve` and `/sell/[id]/{products,pickups}`, and `lib/seller-page.ts`;
- the notice email templates.

**Method:** a manual review following the `/security-review` method. The skill itself won't start because Claude Code runs in WSL with `/home/cmacdonald` as its working directory, which isn't a git repo.

The review traced every new write path (each server action, its command, the `allow` rule and the SQL scope) and every new read path (each query, the RLS policy that applies, and what the page renders). It looked for:

- IDOR: access to other people's orders, products or pickups;
- privilege escalation;
- the hidden-address and payment-note privacy rules;
- injection (SQL, HTML, JSON-LD, email);
- race conditions and double submits;
- notices.

**Result: no high-confidence vulnerabilities.** What was checked and holds:

- **Seller writes** (`saveProduct`, `archiveProduct`, `addPickupDate`, `removePickupDate`, `setStock`, `updateReservation`): each one has `allow: { memberOf: sellerId }`. Every UPDATE and SELECT is also filtered by `seller_account_id = sellerId`, so another farm's product, pickup or order IDs can't be used. `setStock` checks both the pickup and the products against the seller.
- **Shopper writes:** `cancelReservation` filters on `shopper_id = me`. Order IDs come from the client, so `placeReservation` checks them: an existing ID owned by someone else returns not found, so an order can't be taken over. Products are checked against the pickup's seller and must not be archived. Stock rows are locked in product order. A seller can't reserve from their own page.
- **Hidden address:** it's enforced in RLS (`read_confirmed_shopper`). The shopper must have a confirmed order at that farm, the pickup must be at the farm, and the visibility must be `on_acceptance`. `getReservation` also shows it only while the order is confirmed and at the farm. A gardener who picks "area" never reveals an address.
- **Farmer pickup page:** it lists shoppers' names and notes. `loadSeller` checks membership, and the query has its own `app.is_member()` check.
- **New tables:** RLS is on for all of them, `anon` and `authenticated` have no rights, and `stock_events` can only be read by members and admins.
- **Output:** React escapes all user text. The only raw HTML is the JSON-LD block, which escapes `<`. Emails are plain text sent through Resend's JSON API, so header injection isn't possible. Addresses and payment notes are kept out of email on purpose.

**Hardening notes (not vulnerabilities):** see `TODO.md` P2.

1. `seller_accounts.payment_note` is a column on a table anyone can read. Only application code keeps it private until a reservation is confirmed, because no public query selects it. A future `selectAll()` or new column list could leak it. Consider moving it to a member-only table, like `private_places`, or revoking the column from `app_reader`.
2. Stock hoarding: one account can reserve all of a farm's stock (up to 999 per item, 20 reservations a minute) and never collect it. This is a business-abuse risk, not a code flaw. Consider a per-shopper cap of open reservations per farm.
3. `updateReservationAction` calls `revalidatePath()` with the `sellerId` and `pickupDateId` from the form, even when the command fails. It's harmless because those pages are dynamic, but it's cleaner to revalidate only on success.

## 2026-12-18: dependency CVE check, with a code review attempt

**Scope:** every locked dependency (`pnpm-lock.yaml`), with the current Vite exploits as the priority. A code review of the uncommitted changes was also attempted (see below).

**Method:**

- `pnpm audit` against the npm and GitHub advisory database.
- Checked every Vite advisory in the GitHub advisory database against the locked Vite version.
- Checked the Vite versions locked in each commit of `pnpm-lock.yaml`.
- Searched the repo for anything that exposes a dev server to the network (`--host`, `server.host`, `0.0.0.0`, Vitest UI or browser mode).
- Checked the Next.js December 15, 2026 security release against the locked Next.js version.

**Findings:** see `DEPENDENCY-AUDIT.md`. In short:

- No critical or high issues.
- One moderate issue, dev-only: terser (GHSA-6jpm-p5cq-9q44).
- Vite 8.4.3 is not affected by CVE-2026-140097 or any other Vite advisory.
- Next.js 16.5.2 already has the December 15 fixes.

**Code review:** done the same day; see the entry above. At first it was not done. `/security-review` has to run with the repository as Claude Code's working directory, and this session was started in `/home/cmacdonald`. The uncommitted changes to review are the Release 2 work: orders, reserve, pickups, products, print, notices, sellers, removals and access rules. Tracked in `TODO.md`.
