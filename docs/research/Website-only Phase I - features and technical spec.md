# Website-only Phase I: features and technical specification

> **Updated December 14, 2026:** [PHASE-1-PLAN.md](../PHASE-1-PLAN.md) replaces this document's scope, payments and schedule. Phase 1 is a US website with no online payments. Apps and payments are Phase 2. [PHASE-1-ENGINEERING.md](../PHASE-1-ENGINEERING.md) replaces its permission model, stock model, package layout, API timing and live updates, so the diagrams below are out of date.
>
> **Updated December 16, 2026:** the website runs on Cloudflare Workers, not Vercel, and its scheduled jobs are Worker cron triggers. See [PHASE-1-ENGINEERING.md](../PHASE-1-ENGINEERING.md) section 17. Mentions of Vercel below are history.

*Working name: **[AppName]** (placeholder until a name is chosen). Drafted December 14, 2026. This narrows the [Feature outline - Phase I MVP](Feature%20outline%20-%20Phase%20I%20MVP.md) (33 features, website plus app) to a **website-only** first release that a small team can build in about **one month**, and specifies it in enough detail to start building. It keeps the stack from [Technical architecture - website and app](Technical%20architecture%20-%20website%20and%20app.md) (Vercel, Cloudflare, Supabase, email and Google sign-in) and is laid out so the Expo iOS and Android app can be added later without rework. Product direction comes from the [Product vision](Product%20vision%20-%20the%20farm%20network%20app.md).*

---

## The short version

- **Ship one website that works well on a phone.** It is a mobile-first, installable web app (a PWA): sellers can add it to their home screen and use it like an app at the stand, in the field and at the market.
- **31 of the 33 Phase I features ship on the web**, most of them unchanged; events and gift cards are stretch goals. A few are reshaped for the browser, and a short list moves to the app phase (native push, offline map downloads, on-device voice models, Apple sign-in, full offline sync, Tap to Pay).
- **"Say it to list it" survives on the web** as *say or type it to list it*: the seller taps the microphone on their phone's own keyboard (on-device dictation on modern phones), and the shared parser turns the text into a draft listing. No cloud speech, no AI pitch.
- **Update by text becomes the no-signal workhorse** until the app exists: a seller with one bar texts "eggs sold out" and it's done.
- **Offline-lite on the web.** The installed site keeps today's orders, pickup lists and the seller's catalog readable offline, and queues a small set of actions (availability changes, stand and market sales) to send when signal returns. Full offline sync arrives with the app.
- **The app plugs in later through five seams built now:** one monorepo, one shared domain layer, one versioned HTTP API (`/api/v1`) that the website itself uses for every change, one Supabase Auth project that accepts both browser cookies and app tokens, and a sync-ready database (client-made IDs, append-only ledgers, soft deletes, per-seller scoping). The app becomes a new client of things that already exist, not a second backend.

---

## Part 1: The website-only feature set

### What changes when the app isn't there yet

| Concern | Website + app plan | Website-only Phase I |
|---|---|---|
| In-the-field selling | App first | Mobile web, installable to the home screen, large tap targets, works one-handed |
| No signal | Full offline database on the phone | Text-message updates (#18), plus a small offline queue for availability and sales on the installed site |
| Voice listing | On-device speech and models in the app | The phone keyboard's own dictation plus the shared parser |
| Alerts | Push, text, email | Email and text now; browser push is a stretch goal; app push later |
| Sign-in | Email, Google, Apple, phone code | Email and Google (Corey's choice). Phone number is verified in settings for texts. Apple sign-in comes with the app, which is when Apple requires it. |
| Map offline | Downloaded county maps | Online map with the last view cached; downloads come with the app |

### Tags used below

- **Status:** **Ship** (in the month), **Stretch** (week 4 if on schedule, otherwise first follow-up), **Reshaped** (ships in a web form different from the original outline).
- **Offline (installed site):** **Queued** (works with no signal and sends later), **Cached** (last-loaded copy readable offline), **Online only**.
- Feature numbers match the original outline so the two documents stay linked.

### Step 1A: Foundations (week 1)

| # | Feature | Website-only scope | Status | Offline |
|---|---|---|---|---|
| 1 | Sign up and sign in | Email (6-digit code or magic link, optional password) and Google. Self-serve. Phone number added and verified in account settings, used for texts and "update by text." | **Reshaped** (no Apple or phone-code sign-in yet) | Stays signed in |
| 2 | Choose your role | "What do you do?" step: buy food / grow in my backyard / run a farm, stand or CSA / run a restaurant or store. One account, several roles. Sets the home page. | Ship | Online only |
| 3 | About, How it works, FAQ, pricing | Static pages per group. Free to list and sell, small fee per sale. | Ship | Cached |
| 4 | "Your data is yours" page | Plain promise plus a link to the export screen. | Ship | Cached |
| 5 | Contact and help | Contact form (Turnstile-protected) and short help articles. | Ship | Online only |
| 6 | Set your location | Browser location or a typed town/ZIP, remembered on the device and in the account. | Ship | Remembered |
| 7 | Search | Products, sellers and towns, typo-tolerant, sorted by distance. | Ship | Online only |
| 8 | Map and directory | One map and list: farms, CSAs and pickup spots, stands and honor boxes, markets, u-pick, gardeners. Filters for type, product, certified, open now, distance. | Ship | Last view cached |
| 9 | Seller profiles | Description, photos, products, hours, pickup spots, how they sell, certifications, social links. Gardeners show only a rough area until a sale is confirmed. Server-rendered for search engines. | Ship | Viewed profiles cached |
| 10 | In season now | This month's local produce, linked to sellers who have it. | Ship | Cached |
| 11 | Favorites and alerts | Save sellers. Weekly "what's fresh near you" email. Optional text alert when a favorite marks something back in stock. | **Reshaped** (email and text; browser push is Stretch) | Favorites cached |
| 12 | Events | Farm days, u-pick weekends, market days, CSA deadlines on profiles and a local list. | **Stretch** | Cached |
| 13 | Reviews | Verified buyers rate and review; sellers reply; anyone can flag. | Ship | Online only |
| 14 | Messages | Simple buyer-to-seller thread tied to an order or listing, with an email or text nudge for new messages. Live updates while the page is open. | Ship | Online only |

### Step 1B: Selling basics (week 2)

| # | Feature | Website-only scope | Status | Offline |
|---|---|---|---|---|
| 15 | Product listings | Photo, unit (each, dozen, pound, bunch), price, quantity. Sell by weight with the final price set at pickup. Photos resized in the browser before upload. | Ship | Catalog cached |
| 16 | Live availability | A phone-sized "Today" screen: every product with in stock / low / sold out buttons and a quantity stepper. Shows on the map within seconds. | Ship | **Queued** |
| 17 | Say or type it to list it | A text box on the Today screen. The seller types, pastes or dictates with the keyboard microphone ("peppers twelve dozen three dollars a dozen, eggs sold out"). The shared parser fills in a draft for the seller to check and post. Prices default to last week's. | **Reshaped** | Parser runs offline; posting is **Queued** |
| 18 | Update by text | Seller texts the app's number; it updates availability and texts back a confirmation or a one-line question. | Ship | Any signal that carries a text |
| 19 | Order ahead for pickup | Pickup windows per place. Confirmation and reminder by email or text. | Ship | Customer's orders cached |
| 20 | One cart across sellers | One checkout, one order per seller. | Ship | Online only |
| 21 | Card payments and payouts | Cards, Apple Pay and Google Pay in the browser through Stripe. Sellers onboard through Stripe and are paid to their bank. Fee per sale, no monthly fee. | Ship | Online only |
| 22 | Pay at an unattended stand | Printable QR sign that opens a fast, no-account page showing today's stock, paid by phone. | Ship | Needs signal |
| 23 | Stand and market sales log | Phone-sized screen to record cash, check and QR-card sales; keeps stock and totals right. | Ship | **Queued** |
| 24 | Seller order dashboard | Today's orders, pickup list, harvest and pack list. Print-friendly. | Ship | Cached |
| 25 | Sales summary | Totals by day, week, product and channel. | Ship | Cached |
| 26 | Export your data | Customers, products, orders and sales as CSV files, any time. | Ship | Online only |

### Step 1C: What makes [AppName] different (week 3)

| # | Feature | Website-only scope | Status | Offline |
|---|---|---|---|---|
| 27 | Restock: gardeners sell in bulk | Gardener posts a lot; nearby stands, farms, CSAs and restaurants buy all or part at a wholesale price and pick a pickup time. | Ship | Posting **Queued** |
| 28 | Restock alerts | Buyers save wants ("peppers, tomatoes within 5 miles") and get a text or email when a matching lot is posted. | **Reshaped** (text and email; push later) | Online only |
| 29 | Gardener selling basics | Short guides for the launch states. | Ship | Cached |
| 30 | CSA shares | Share sizes, seasons and pickup spots; pay in full or installments; skip a week, change pickup spot, see weeks left; weekly reminders; sliding scale. | Ship | Pickup list cached |
| 31 | Gift cards and gift shares | One-seller gift cards; a CSA share bought for someone else. | **Stretch** (gift shares ship with #30; gift cards are Stretch) | Online only |
| 32 | Import | Upload a CSV or Excel file, match columns, review staged rows, confirm. Templates for Square and Shopify exports first; LFM, Local Line and Barn2Door handled by our team through the same staging screen. | Ship (platform templates beyond two are Stretch) | Online only |
| 33 | Claim your farm | Draft profiles from USDA directories for launch areas, claimed by a code sent to the public contact. "Paste your website link" to pre-fill is Stretch. No copying from LocalHarvest. | Ship (link import is Stretch) | Online only |

### New for the web-only release

| # | Feature | Scope | Status |
|---|---|---|---|
| W1 | Install to home screen | Web app manifest, icons, a gentle "Add [AppName] to your home screen" prompt for sellers after their first listing. | Ship |
| W2 | "Waiting to send" bar | On the installed site, a bar shows "3 updates will send when you're back online" with a list, mirroring the app's planned behavior. | Ship |
| W3 | Get the app (placeholder) | A hidden-until-launch page and smart banner slot for the future app store links. | Ship (hidden) |

### Moved to the app phase

- Native push notifications (#11, #19, #28 push parts) and the notification settings that go with them.
- Offline map downloads for a saved area (#8).
- On-device voice models (Apple Foundation Models, Gemini Nano) behind "say it to list it" (#17). The parser built now is the same one the app will use.
- Sign in with Apple and phone-code sign-in (#1). Apple sign-in is required in practice once the iPhone app offers Google sign-in.
- Full offline database sync with PowerSync (offline orders, offline CSA lists, offline everything).
- Tap to Pay and card payments with no signal (already outside Phase I).

The original "Not in Phase I" list (text-to-order inbox, SNAP, member wallet, Farm Pro, paperwork, hubs) stays out.

**Count:** 31 of the 33 features ship in the month, as written or reshaped. Events (#12) and gift cards (the gift-card half of #31) are Stretch, as are two small pieces of #32 and #33 (extra import templates, website-link import). The app-only parts listed above move to the app phase. That trims roughly a third of the original month's work (the whole app, offline sync, app store review), which is the buffer that makes the month realistic for two or three developers.

---

## Part 2: Technical specification

### 2.1 Design rules that keep the app easy to add

These are the decisions to protect. Each one costs almost nothing now and saves a rewrite later.

1. **One monorepo, one language.** TypeScript everywhere, in a Turborepo with pnpm workspaces. `apps/mobile` is reserved from day one, even if it's empty.
2. **Business rules live in shared packages, never in pages.** Fee math, validation, the parser, order and CSA rules are in `packages/*`. The website imports them; the app will import the same code.
3. **Every change goes through one domain command.** A command is a function with a Zod input schema, an auth check and a database transaction. The website calls commands through Server Actions; the public `/api/v1` calls the same commands. The app will call `/api/v1`. Nothing writes to the database from a page component directly.
4. **The API is the contract.** `/api/v1` is versioned, typed with shared Zod schemas, documented as OpenAPI and covered by tests from week 1, even though only the website's offline queue and webhooks use it at launch. If it works for the website's queue, it works for the app.
5. **Auth works for any client.** Supabase Auth issues the same JWT to every client. The website carries it in cookies; the API also accepts `Authorization: Bearer <token>`. Row-level security uses `auth.uid()`, so the rules hold no matter which client asks.
6. **The database is sync-ready.** Client-generated UUIDs, `updated_at` on every row, soft deletes, append-only ledgers for stock and money, and a `seller_account_id` on every seller-owned row. These are exactly what PowerSync needs to sync per seller later.
7. **Notifications go through channels.** One `notify` service picks email, text or push by user preference. Push is a channel with no sender yet; the app adds the sender and a device-token table that already exists.
8. **Links are app-ready.** Every shareable URL (seller profile, listing, order, stand QR, CSA membership) uses a stable path the app can claim later with Universal Links and Android App Links. Stand QR codes printed now keep working forever.

### 2.2 Stack

| Layer | Choice | Notes for the web-only phase |
|---|---|---|
| Website | **Next.js** (current stable, App Router, React Server Components) on **Vercel** | Server-rendered public pages for search engines; Server Actions for forms; route handlers for `/api/v1`, webhooks and cron. |
| UI | **Tailwind CSS** + **shadcn/ui** (Radix primitives), design tokens in `packages/ui-tokens` | Tokens (colors, spacing, type scale) are plain TS so the app can use them with NativeWind or StyleSheet later. Components themselves are web-only. |
| Forms | **React Hook Form** + Zod resolver | Same Zod schemas as the API. |
| Client data | **TanStack Query** for client-side reads and the offline queue's retry state | The app will use TanStack Query too, so hooks in `packages/api-client` can be shared. |
| Database | **Supabase Postgres** with **PostGIS**, `pg_trgm`, `unaccent` | Unchanged from the architecture doc. |
| DB access in server code | **Supabase client** for RLS-scoped calls as the user; **Drizzle ORM** (or Kysely) with a typed schema for domain commands in transactions | Commands run as the user with RLS on by default (Postgres role `authenticated`, JWT claims set per transaction). Service-role access is limited to webhooks, cron and admin. |
| Migrations | **Supabase CLI** migrations in `packages/db/migrations`, generated TS types | RLS policies are in the migrations and tested in CI. |
| Auth | **Supabase Auth**: email OTP / magic link / optional password, **Google OAuth** | `@supabase/ssr` for cookie sessions in Next.js. Phone verification via Supabase phone change with Twilio. |
| Realtime | **Supabase Realtime** | Live stock on map and profiles, message threads. |
| Payments | **Stripe Connect** (separate charges and transfers), **Payment Element**, **Stripe Billing** for CSA installments | Unchanged design; web SDK only for now. |
| Email | **Resend** + **React Email** templates in `packages/emails` | Also the custom SMTP for Supabase auth emails. |
| SMS | **Twilio** Programmable Messaging (registered 10DLC or toll-free number) | Start registration in week 0. |
| Maps | **MapLibre GL JS** + **Protomaps PMTiles** on **Cloudflare R2** | Read the PMTiles file over HTTP range requests from R2 (custom domain) with the `pmtiles` protocol; add the tile Worker later only if caching needs it. |
| Photos | **Cloudflare R2** via presigned uploads; resized with Cloudflare Image transformations | Supabase Storage for private files (imports, exports). |
| Bot protection | **Cloudflare Turnstile** | Sign-up, contact, reviews, phone verification, stand checkout. |
| Offline-lite | **Serwist** (service worker for Next.js) + **IndexedDB** (via Dexie) outbox | See 2.8. |
| Jobs | **Vercel Cron** calling `/api/cron/*` | Keeps all server code in TypeScript in one place. Heavy or long jobs (imports) run as chunked steps. |
| Errors and analytics | **Sentry**; **PostHog** (or Vercel Analytics for page views only) | |
| DNS | **Cloudflare DNS**, website records **DNS-only** (not proxied) | Per the architecture doc: don't put Cloudflare's proxy in front of Vercel. |

**What's deferred from the architecture doc, and why that's safe:** Expo and EAS (no app yet), PowerSync (the schema is ready for it; see 2.8 and 2.13), Expo Push (channel stub), Sign in with Apple, phone-code sign-in, on-device models, and Supabase Edge Functions. Server logic moves from Edge Functions (Deno) into Next.js route handlers (Node) so it can import the shared TypeScript packages directly. If the API later needs to scale or deploy separately from the website, the thin route handlers can be lifted into a standalone `apps/api` (for example with Hono) because all logic is already in packages.

### 2.3 Monorepo layout

```
apps/
  web/                 Next.js app: pages, Server Actions, /api/v1, webhooks, cron
  mobile/              (reserved; Expo app arrives in the app phase)
packages/
  core/                domain types, Zod schemas, money and fee math, units, time zones, hours/"open now"
  domain/              commands and queries (the business logic), each with input schema + auth rule
  contracts/           /api/v1 route contracts built from core schemas; emits OpenAPI
  api-client/          typed fetch client + TanStack Query hooks for /api/v1 (used by web offline queue, later by the app)
  db/                  migrations, RLS policies, seed scripts, generated DB types, Drizzle schema
  parser/              "say/type/text it" listing parser (web, SMS, later the app)
  notify/              channel router: email, sms, push (stub)
  emails/              React Email templates
  ui-tokens/           design tokens shared with the future app
  config/              tsconfig, eslint, prettier presets
workers/
  link-import/         (Stretch) Cloudflare Worker for "paste your website link"
tooling/
  usda-seed/           script that loads USDA directory data into draft_profiles
```

**Dependency direction:** `core` ← `domain` ← (`apps/web`, later `apps/mobile` through `api-client`). `domain` may import `db`, `parser`, `notify`; nothing in `packages/` imports from `apps/`. A lint rule (eslint `import/no-restricted-paths` or Turborepo boundaries) enforces it, so web-only code can't leak into shared packages.

### 2.4 Request flow

```mermaid
flowchart LR
  subgraph Browser
    PAGE["Pages (RSC)"]
    SA["Forms → Server Actions"]
    OB["Offline outbox<br/>(IndexedDB)"]
  end
  subgraph Later
    APP["Expo app<br/>(PowerSync + api-client)"]
  end
  subgraph "apps/web on Vercel"
    API["/api/v1 route handlers"]
    WH["/api/webhooks/* (Stripe, Twilio)"]
    CRON["/api/cron/*"]
  end
  DOM["packages/domain<br/>commands + queries"]
  DB[("Supabase Postgres<br/>RLS + PostGIS")]
  PAGE --> DOM
  SA --> DOM
  OB --> API
  APP -.-> API
  API --> DOM
  WH --> DOM
  CRON --> DOM
  DOM --> DB
```

- **Reads** on public pages call domain queries from Server Components with caching (`revalidateTag` on writes). Signed-in pages call queries as the user, so RLS applies.
- **Writes** from forms call Server Actions, which are one-line wrappers around domain commands.
- **Queued writes** from the offline outbox call `/api/v1`, which wraps the same commands. This is the path the app will take, so it's exercised in production from launch.

### 2.5 Authentication

**Methods now:** email (6-digit code by default, magic link as fallback, optional password) and Google OAuth. Both through Supabase Auth, emails sent by Resend as custom SMTP.

**Web sessions:** `@supabase/ssr` stores the session in HTTP-only cookies; Next.js middleware refreshes it. Server code creates a per-request Supabase client from cookies.

**API auth (`/api/v1`):** accepts either the cookie session (same-site calls from the website) or `Authorization: Bearer <supabase access token>` (the future app). One helper, `getActor(request)`, returns `{ userId, roles, sellerAccountIds }` either way. Cookie-authenticated API calls require a same-origin check or CSRF token.

**Phone number:** added in settings, verified with a text code (Supabase phone change flow with Twilio as SMS provider), stored on `profiles.phone_e164` with `phone_verified_at`. Required to use update-by-text.

**Prepared for the app:**

- The Google provider is configured with a web client ID now. iOS and Android client IDs are added to the same Supabase provider later, so a person who signed up with Google on the web signs into the app as the same account.
- Supabase redirect URL allow-list reserves the app's custom scheme (`[appname]://auth-callback`) and Universal Link paths.
- Sign in with Apple is turned on in Supabase when the app ships. Accounts link by verified email, and the profile settings page already has a "Linked sign-in methods" section.
- Account deletion (required by both app stores) ships now as a settings action, so it exists before app review.

**Roles:** as in the architecture doc. `profiles` (one per person), `seller_accounts` (kind: farm, stand, csa, gardener, restaurant_store, market), `memberships` (profile × seller account × role: owner, staff). Everyone can buy. The role step sets `profiles.primary_role` for the home page only; permissions come from memberships and RLS.

### 2.6 Data model

Tables are the ones in the architecture doc (section 4); they don't change for the web-only phase. What this spec adds is the conventions that make them sync-ready.

**Conventions for every table**

| Rule | Why it matters for the app |
|---|---|
| Primary key `id uuid`, generated by the client when the client creates the row (UUIDv7 for time ordering), server default as fallback | An offline phone (or the web outbox) can create a row and refer to it before the server has seen it. Sending the same row twice is a no-op. |
| `created_at`, `updated_at timestamptz`, updated by trigger | Last-write-wins and incremental sync. |
| `deleted_at timestamptz` soft delete on user-editable rows | A sync client has to learn that a row was deleted. Hard deletes only for account deletion and data retention jobs. |
| `seller_account_id` on every seller-owned row (products, listings, places, orders, sales_log, csa_*, restock_lots, gift_cards, imports) | Becomes the PowerSync bucket key ("sync everything for seller X"). Also makes RLS simple. |
| Money as `integer` cents plus `currency char(3)` default `'USD'` | No floating point. Same math in `packages/core`. |
| Quantities as `numeric(12,3)` with a `unit` enum | Pounds and dozens both work. |
| Append-only ledgers: `stock_events`, `sales_log`, `gift_card_ledger`, `csa_pickup_events` | Offline writes from two devices never conflict; totals are sums. |
| Status fields carry `status_changed_at` (client time) | Last-write-wins on availability uses when the seller tapped, not when it arrived. |
| `client_mutation_id uuid unique` on ledger tables | Idempotency for queued writes. |

**Added tables for this phase**

- `phone_verifications` is handled by Supabase; no table needed.
- `notification_preferences` (profile × event type × channel: email, sms, push) and `notification_log` (sent messages, for caps and debugging).
- `device_tokens` (profile, platform: `web_push` | `ios` | `android`, token, last_seen_at). Empty until browser push or the app ships; created now so preferences can reference it.
- `api_idempotency` (key, actor, request hash, response, created_at; purged after 7 days) for `Idempotency-Key` on POSTs.
- `compute_ledger` (account, kind, units, created_at), per the architecture doc's "show farmers what their account used" idea. Rarely written in Phase I.

**Gardener privacy** is unchanged: exact address in `private_place_details`, public `places.location` snapped to a ~1 km grid, exact pickup address revealed on the order after payment.

**Search and directory** use Postgres: a generated `tsvector` on products and seller names, `pg_trgm` for typos, PostGIS `ST_DWithin` for radius and `&&` for map bounding boxes. One SQL function, `directory_search(bbox, center, filters, query, cursor)`, serves both the map and the list.

**RLS:** every table has policies for anon (public reads only), buyer, seller owner, seller staff, admin. Policies are tested in CI with pgTAP or a TypeScript test suite that signs in as each role against a local Supabase.

### 2.7 The API (`/api/v1`)

**Shape:** JSON over HTTPS, resource-oriented, contracts defined in `packages/contracts` from the Zod schemas in `packages/core`, using **oRPC** (or **ts-rest**) so the same contract types the server handler, the typed client and the generated OpenAPI document. Pick one at kickoff; both fit this pattern.

**Conventions**

- Versioned path: `/api/v1/...`. Breaking changes go to `/api/v2`; the app phase will pin a version, and old app versions keep working.
- Auth: cookie or Bearer token (2.5). Anonymous access only on public reads and stand checkout.
- `Idempotency-Key` header required on every POST that creates something or moves money.
- Pagination: cursor-based (`?cursor=...&limit=...`), never page numbers.
- Errors: one shape, `{ error: { code, message, field_errors? } }`, with stable `code` strings (`price_negative`, `sold_out`, `not_seller_member`). The app will show the same plain messages.
- Times in ISO 8601 UTC; money in cents with currency.
- Rate limits per actor and per IP on sensitive routes (Upstash Redis or a Postgres-backed limiter).

**Resources in Phase I** (all backed by domain commands and queries):

| Area | Endpoints (abbreviated) |
|---|---|
| Me | `GET /me`, `PATCH /me`, `POST /me/roles`, `DELETE /me` (account deletion), `GET/PUT /me/notification-preferences` |
| Directory | `GET /directory?bbox=&q=&filters=`, `GET /sellers/{slug}`, `GET /places/{id}`, `GET /in-season?lat=&lng=` |
| Favorites | `GET/POST/DELETE /me/favorites` |
| Seller setup | `POST /seller-accounts`, `PATCH /seller-accounts/{id}`, `POST /seller-accounts/{id}/places`, `POST /uploads/presign` |
| Catalog | `GET/POST /seller-accounts/{id}/products`, `PATCH/DELETE /products/{id}` |
| Availability | `POST /listings/{id}/status`, `POST /stock-events` (batch), `POST /parse-listing` (text in, draft out; also runs client-side) |
| Sales log | `POST /sales-log` (batch) |
| Cart and checkout | `POST /checkouts` (cart → payment intent), `GET /checkouts/{id}` |
| Orders | `GET /me/orders`, `GET /seller-accounts/{id}/orders?date=`, `POST /orders/{id}/ready`, `POST /orders/{id}/picked-up`, `POST /orders/{id}/finalize-weight` |
| Stand | `GET /stands/{code}` (public), `POST /stands/{code}/checkout` |
| CSA | `GET/POST /seller-accounts/{id}/csa-programs`, `POST /csa-memberships`, `POST /csa-memberships/{id}/skip`, `POST /csa-memberships/{id}/pickup-place`, `GET /seller-accounts/{id}/csa-pickups?week=` |
| Restock | `GET /restock/lots?near=`, `POST /restock/lots`, `POST /restock/lots/{id}/claims`, `GET/POST/DELETE /me/restock-wants` |
| Reviews | `POST /reviews`, `POST /reviews/{id}/reply`, `POST /flags` |
| Messages | `GET /conversations`, `GET/POST /conversations/{id}/messages` |
| Data | `POST /seller-accounts/{id}/exports`, `POST /imports`, `GET /imports/{id}/rows`, `POST /imports/{id}/commit` |
| Claim | `GET /claims/search?q=`, `POST /claims/{draftId}/start`, `POST /claims/{draftId}/verify` |

**Not under `/api/v1`:** `/api/webhooks/stripe`, `/api/webhooks/twilio`, `/api/cron/*` (secret-protected), and admin routes.

### 2.8 Offline-lite on the web

The goal is the same promise as the app, sized for a browser: a seller at a stand with no signal can still mark things sold out and record sales.

**Service worker (Serwist):**

- Precache the app shell and the seller pages: Today (availability), Sales log, Orders, Pickup list, CSA pickups.
- Runtime cache (stale-while-revalidate) for the seller's own catalog, today's orders and this week's CSA pickup list, plus viewed public profiles and static content pages.
- Map tiles use the browser's HTTP cache only; no area downloads.

**Outbox (IndexedDB via Dexie):**

- Queued actions: availability status changes, stock events, sales log entries, Restock lot posts, and "say/type it" drafts the seller confirmed.
- Each entry is `{ client_mutation_id, endpoint, body, created_at, attempts, last_error }`, and every body carries client-generated row IDs.
- The page shows changes immediately (optimistic), writes the entry, and a flusher sends entries in order to `/api/v1` when `navigator.onLine` flips, on page focus, and on a timer. Background Sync is used where the browser supports it (Chrome, Android), with the focus and timer fallback for Safari.
- Server rejections come back with the stable error code and show in the "waiting to send" list with the plain reason, never silently dropped.
- Sessions: queued requests use the cookie session. If the session expired while offline, the flusher pauses and asks the seller to sign in again; the outbox survives.

**Why not PowerSync on the web now:** PowerSync has a web SDK, but running SQLite in the browser adds weight and edge cases (storage eviction on iOS Safari, multi-tab locking) that aren't worth it for the few actions a browser needs offline. The outbox talks to the same endpoints and tables PowerSync will use, so the move is additive: in the app phase, PowerSync's upload handler calls these same `/api/v1` batch endpoints. The website can adopt the PowerSync web SDK later if sellers rely on it offline more than expected.

### 2.9 Map and directory

- **MapLibre GL JS** with a Protomaps basemap style. The PMTiles file (a US extract, or a regional extract for launch states) sits on R2 behind a custom domain (`tiles.[appname].com`) and is read with the `pmtiles` JS protocol through HTTP range requests. Long cache headers.
- **Directory layer:** a GeoJSON source fed by `GET /directory?bbox=` with server-side clustering (`ST_ClusterDBSCAN` or grid snapping at low zoom) so the payload stays small on rural data plans.
- **Live stock:** the map subscribes to Supabase Realtime changes on `listings` within the visible sellers and updates badges in place.
- **Geocoding:** US Census gazetteer (towns and ZIP centroids) loaded into Postgres for "type a town or ZIP." Seller street addresses geocoded at setup with a low-volume paid geocoder (Geocodio or Stadia).
- **"Open now"** computed in `packages/core` from hours plus the place's IANA time zone, shared by server and (later) app.
- **SEO:** each seller, place and town page is server-rendered with structured data (`LocalBusiness`/`Farm`, `Product`, `Offer`, `Event`), a sitemap, and stable URLs (`/s/{seller-slug}`, `/near/{state}/{town}`).

### 2.10 Payments

Same Stripe Connect design as the architecture doc, with web specifics:

- **Seller onboarding:** Stripe-hosted onboarding (Express-style connected accounts; confirm current Express pricing and negative-balance terms with Stripe, which changed in mid-2026). Account status mirrored from `account.updated` webhooks.
- **Checkout:** one PaymentIntent per checkout on the platform account, **Payment Element** for cards, Apple Pay and Google Pay (register the domain for Apple Pay). After `payment_intent.succeeded`, one Transfer per seller order with `transfer_group = checkout_id`, minus the platform fee from `packages/core/fees`.
- **Sell by weight:** manual capture with an estimate; seller enters final weight at pickup (`finalize-weight`), and the command captures the final amount (capped at the authorized amount). Pickup windows limited to within the card-hold period; otherwise charge the estimate and refund the difference.
- **Stand QR (`/q/{stand-code}`):** tiny server-rendered page, under ~100 KB before the payment form loads, no account needed, Turnstile on submit, Apple Pay and Google Pay first. Funds go to the stand owner's connected account (destination charge).
- **CSA installments:** Stripe Billing subscription schedule with a fixed number of phases on behalf of the farm's connected account. Skips and pickup changes live in our tables.
- **Webhooks:** `/api/webhooks/stripe` verifies the signature, stores the event ID in `stripe_events` to drop duplicates, then calls domain commands. Only webhooks mark anything paid.
- **App phase:** the Stripe React Native SDK will use the same `POST /checkouts` endpoint, which already returns a client secret. Physical goods are exempt from Apple and Google in-app payment rules.

### 2.11 Notifications, email and text

- **`packages/notify`:** `notify(profileId, event, data)` looks up `notification_preferences`, renders the template for each enabled channel and sends. Channels: `email` (Resend), `sms` (Twilio), `push` (stub that logs; filled in by web push or Expo push later). Texts are opt-in and capped per person per day; every send goes to `notification_log`.
- **Events in Phase I:** order confirmed, order ready, pickup reminder, new message, favorite back in stock, Restock match, CSA weekly reminder, CSA payment failed, weekly digest, claim code, export ready.
- **Scheduled jobs (Vercel Cron → `/api/cron/*`):** weekly digest (Thursday morning local time, batched by time zone), pickup reminders (hourly), CSA weekly reminders (daily), expiring card holds (daily), USDA re-seed (monthly), data retention (nightly).
- **Update by text (#18):** Twilio webhook to `/api/webhooks/twilio` (signature verified) → match `phone_e164` to a verified seller → `packages/parser` → apply clear changes through the same availability commands → reply with a confirmation or a numbered question, stored in `sms_sessions` for the follow-up reply. STOP/HELP handled per carrier rules.

### 2.12 "Say or type it to list it" and the parser

- `packages/parser` is pure TypeScript with no dependencies on the browser or Node: number words ("twelve dozen," "a dozen dozen"), units, prices ("three dollars a dozen," "$3/lb"), status words ("sold out," "low," "back"), and fuzzy matching against the seller's own catalog (trigram similarity). Returns `{ items: [{ productId | newName, quantity, unit, price, status, confidence }], unparsed }`.
- The web uses it client-side on the Today screen (works offline) and server-side for texts. A big table-driven test suite of real phrases from farmers is the main quality tool.
- The keyboard microphone is the dictation path on the web; iOS and recent Android keyboards dictate on the device. The site does not use the browser Web Speech API, because Chrome sends that audio to a cloud service, which conflicts with the product's "nothing leaves the farm" stance.
- In the app phase, the same parser runs first, and Apple's and Google's on-device models handle only low-confidence results, as the architecture doc describes.

### 2.13 Import and claim

As in the architecture doc (section 10), running in Next.js instead of Edge Functions:

- Upload to private Supabase Storage → `POST /imports` → a chunked parse step (`papaparse` for CSV, `SheetJS` for Excel) writes `import_rows` with per-row errors → seller maps columns and reviews → `commit` creates products, prices and contacts in one transaction per chunk. Platform detection by header signature; Square and Shopify templates in week 3.
- Imported customers are stored as the farm's contacts, never emailed by us.
- USDA seed script in `tooling/usda-seed` loads draft profiles for launch areas. Claiming sends a code to the public email or phone on the record; anything else goes to a manual review queue in the admin screen.
- No crawling or copying LocalHarvest. A farm pasting its own link is Stretch and needs the lawyer's view noted in the architecture doc.

### 2.14 Website pages

| Area | Routes |
|---|---|
| Public | `/`, `/how-it-works`, `/pricing`, `/your-data`, `/help`, `/contact`, `/gardeners/selling-basics/{state}` |
| Discover | `/map`, `/search`, `/in-season`, `/near/{state}/{town}`, `/s/{seller-slug}`, `/p/{place-id}`, `/events` (Stretch) |
| Buy | `/cart`, `/checkout`, `/orders`, `/orders/{id}`, `/csa/{program-slug}`, `/me/csa`, `/me/favorites`, `/messages` |
| Stand | `/q/{stand-code}` (QR target, no account) |
| Sell (mobile-first) | `/sell/today` (availability + say/type), `/sell/sales-log`, `/sell/orders`, `/sell/pickups`, `/sell/csa/pickups` |
| Sell (setup, desktop-friendly) | `/sell/profile`, `/sell/places`, `/sell/products`, `/sell/csa`, `/sell/payouts`, `/sell/summary`, `/sell/import`, `/sell/export`, `/sell/qr` (printable signs) |
| Restock | `/restock` (lots near me), `/restock/new`, `/restock/wants` |
| Account | `/sign-in`, `/welcome` (role step), `/settings`, `/settings/phone`, `/settings/notifications`, `/claim` |
| Admin | `/admin/claims`, `/admin/imports`, `/admin/flags` (internal role only) |

`/s/*`, `/p/*`, `/orders/*`, `/csa/*` and `/q/*` are the paths the app will claim with Universal Links and App Links, so links in emails and texts open the app once it's installed.

### 2.15 Security and privacy essentials

- RLS on every table, tested per role in CI.
- Service-role key only in webhooks, cron and admin server code; never in the browser.
- Server Actions and `/api/v1` validate every input with the shared Zod schemas and check membership in the domain layer as well as RLS.
- Content Security Policy that allows Stripe, R2 and tile hosts only.
- Turnstile and rate limits on everything that sends a text or email or creates an account.
- Gardener exact addresses private until a paid order.
- Card data never touches our servers (Stripe Payment Element).
- Data export and account deletion live from launch.
- Supabase daily backups; turn on point-in-time recovery once money is moving.

### 2.16 Environments, testing and delivery

| Need | Tool |
|---|---|
| Source and CI | GitHub + GitHub Actions: typecheck, lint (with package boundary rules), unit tests (Vitest), RLS tests against local Supabase, migration check, OpenAPI diff check on `/api/v1` |
| Previews | Vercel preview per pull request; Supabase branching or a shared staging project |
| End-to-end | Playwright on a phone-sized viewport for the seller flows (Today, sales log offline then online, checkout with Stripe test cards, stand QR) |
| Environments | local (Supabase CLI, Stripe CLI for webhooks), staging (Stripe test mode, Twilio test numbers), production |
| Monitoring | Sentry (web and server), PostHog funnels for sign-up → first listing → first sale |

### 2.17 Four-week build plan

Two or three developers, matching the steps in Part 1.

| Week | Focus | Done when |
|---|---|---|
| **Week 0** | Paperwork | Domain on Cloudflare, Vercel and Supabase projects, Stripe platform account and Connect settings, **Twilio number registration started**, Google OAuth client, USDA data pulled, Protomaps extract on R2. |
| **Week 1** | Foundations | Monorepo with package boundaries; schema, conventions and RLS tests; auth (email, Google), roles, phone verification; content pages; places and seller profiles; directory search and map; `/api/v1` skeleton with contracts, OpenAPI and idempotency; notify package with email. |
| **Week 2** | Selling | Products and listings; Today screen with live availability and Realtime; parser and say/type it; Stripe onboarding, multi-seller checkout, order ahead with pickup windows, sell by weight; stand QR pages and printable signs; seller dashboard; sales log; service worker and outbox. |
| **Week 3** | Differentiators | Restock lots, claims and wants with alerts; CSA programs, installments, skips and pickup lists; gift shares; spreadsheet import with Square and Shopify templates; USDA drafts and claiming; update by text. |
| **Week 4** | Polish and launch | Favorites and weekly digest; reviews; messages; sales summary; export; account deletion; install prompt and "waiting to send" bar; Playwright runs on real phones with airplane mode; Stretch items if on schedule. |

**Start early:** Twilio registration (week 0), the outbox and offline tests (week 2, not week 4), Stripe Connect onboarding and CSA installments (week 2–3).

### 2.18 Adding the app later: what it reuses and what it adds

| Piece | Built in the web phase | Added in the app phase |
|---|---|---|
| Repo | `apps/mobile` reserved; package boundaries enforced | Expo app (Expo Router), EAS Build, Submit and Update |
| Business rules | `core`, `domain`, `parser`, `notify` | Nothing new; the app imports `core` and `parser` directly |
| API | `/api/v1` with contracts, OpenAPI, idempotency, batch endpoints | Typed client from `packages/api-client` in the app |
| Auth | Supabase project, Bearer token support, redirect URLs reserved | Native Google client IDs, Sign in with Apple, phone-code sign-in, secure token storage |
| Data | Client UUIDs, soft deletes, `updated_at`, `seller_account_id`, ledgers | PowerSync service, sync rules per seller and buyer, upload handler calling `/api/v1` batch endpoints |
| Offline | Outbox and "waiting to send" behavior proven on the web | Full local SQLite database, offline map downloads, background sync |
| Notifications | `notify` with a push stub, `device_tokens` table | Expo Push sender, token registration, push preferences on by default in the app |
| Payments | `POST /checkouts` returns a client secret | Stripe React Native SDK, later Tap to Pay |
| Voice | Parser and its test suite | On-device dictation plus optional Apple Foundation Models / Gemini Nano for low-confidence lines |
| Links | Stable `/s`, `/p`, `/orders`, `/csa`, `/q` paths | `apple-app-site-association` and `assetlinks.json` so those links open the app |
| Design | `ui-tokens` | Native components built on the same tokens |

A realistic estimate for the first app release on top of this is three to five weeks, most of it on offline sync, native screens for the field workflows and app store review, because no backend work has to be redone.

### 2.19 Open decisions

1. **oRPC or ts-rest** for the API contracts. Both give typed contracts and OpenAPI; pick at kickoff and don't mix.
2. **Drizzle or Kysely** for typed queries inside domain commands, alongside the Supabase client. Either works with RLS-as-user transactions.
3. **Browser push as Stretch.** Web push works on Android and on iPhones when the site is installed to the home screen. Worth it only if sellers install the site; decide after week 2.
4. **Gift cards in or out of the month.** Recommended as Stretch; gift shares cover the CSA holiday case.
5. **Photos on R2 or Supabase Storage only.** R2 recommended (no download fees); Supabase-only is simpler for the first months.
6. **App name.** Domain, Twilio sender, Stripe statement descriptor and the app's link scheme all need it before week 0 paperwork.

---

## Sources

- Project documents: [Feature outline - Phase I MVP](Feature%20outline%20-%20Phase%20I%20MVP.md); [Technical architecture - website and app](Technical%20architecture%20-%20website%20and%20app.md); [Product vision](Product%20vision%20-%20the%20farm%20network%20app.md); [Local food marketplace software landscape](Local%20food%20marketplace%20software%20landscape.md).
- External references are the ones listed in the technical architecture document (Supabase Auth, PowerSync, Stripe Connect, Protomaps, on-device models). Library choices new to this document (Serwist, Dexie, oRPC or ts-rest, Drizzle or Kysely, shadcn/ui, TanStack Query) are well-established open-source projects; confirm current versions at kickoff.
