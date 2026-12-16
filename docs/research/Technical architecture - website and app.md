# Technical architecture: [AppName] website and companion app

> **Updated December 14, 2026:** [PHASE-1-PLAN.md](../PHASE-1-PLAN.md) replaces this document's scope, payments and schedule. Phase 1 is a US website with no online payments. Apps and payments are Phase 2. [PHASE-1-ENGINEERING.md](../PHASE-1-ENGINEERING.md) replaces its permission model, stock model, package layout, API timing and live updates, so the diagrams below are out of date.
>
> **Updated December 16, 2026:** the website runs on Cloudflare Workers, not Vercel, and its scheduled jobs are Worker cron triggers. See [PHASE-1-ENGINEERING.md](../PHASE-1-ENGINEERING.md) section 17. Mentions of Vercel below are history.

*Working name: **[AppName]** (placeholder; Barn & Market is the current lead). Drafted December 13, 2026. Covers the 33 Phase I features in the [Feature outline - Phase I MVP](Feature%20outline%20-%20Phase%20I%20MVP.md) and the constraints in the [Product vision](Product%20vision%20-%20the%20farm%20network%20app.md). Starting stack, as requested: **Cloudflare, Vercel and Supabase, with email and Google sign-in**. Alternatives appear only where something clearly fits better, with the reason.*

---

## The short version

- **Keep the stack.** Supabase (Postgres, Auth, Realtime, Edge Functions) is the backend. Vercel hosts the website. Cloudflare handles DNS, bot protection, and cheap storage for photos and map tiles. All three fit the MVP well.
- **One codebase in TypeScript.** A monorepo with a **Next.js** website and an **Expo (React Native)** app for iOS and Android, sharing types, validation and business rules.
- **Six additions the features need,** none of which replace the requested stack:
  1. **PowerSync** for offline-first sync between the phone's local database and Supabase. This is the biggest single decision, because "works in the barn" is the product's edge.
  2. **Stripe Connect** for cards, Apple Pay, Google Pay, seller payouts, the honor-box QR code and CSA installments.
  3. **MapLibre with Protomaps tiles on Cloudflare R2** for a map that works offline and costs almost nothing to serve.
  4. **Twilio** for text-code sign-in, order texts and "update by text."
  5. **Resend** for email and **Expo Push** for push notifications.
  6. **Sign in with Apple** next to Google. Apple requires it in practice when an iPhone app offers Google sign-in, and the feature outline already lists it.
- **No cloud AI in Phase I.** "Say it to list it" uses the phone's own offline dictation and a small rules-based parser that runs on every phone. Newer phones can use Apple's or Google's on-device models to handle messier speech. Nothing leaves the farm, and nothing essential depends on a model.

---

## 1. System overview

```mermaid
flowchart LR
  subgraph Clients
    APP["Mobile app<br/>Expo / React Native<br/>local SQLite (PowerSync)"]
    WEB["Website<br/>Next.js on Vercel"]
    QR["Honor-box QR page<br/>phone browser, no app"]
    SMS["Any phone<br/>text messages"]
  end

  subgraph Cloudflare
    DNS["DNS + Turnstile<br/>(bot protection)"]
    R2["R2 storage<br/>photos + map tiles"]
    WK["Workers<br/>tile serving, link import"]
  end

  subgraph Supabase
    AUTH["Auth<br/>email, Google, Apple, phone"]
    PG[("Postgres + PostGIS<br/>row-level security")]
    RT["Realtime<br/>messages, live stock"]
    EF["Edge Functions<br/>payments, SMS, import, jobs"]
    ST["Storage<br/>private files"]
  end

  PS["PowerSync<br/>sync service"]
  STRIPE["Stripe Connect"]
  TW["Twilio SMS"]
  MAIL["Resend email"]
  PUSH["Expo Push"]

  APP <--> PS <--> PG
  APP --> AUTH
  WEB --> AUTH
  WEB --> PG
  QR --> WEB
  APP --> R2
  WEB --> R2
  WK --> R2
  SMS <--> TW --> EF
  EF --> PG
  STRIPE -- webhooks --> EF
  EF --> STRIPE
  EF --> MAIL
  EF --> PUSH
  RT --> APP
  RT --> WEB
  DNS --> WEB
```

**How the pieces divide the work**

| Layer | Service | Role |
|---|---|---|
| Website | **Vercel** (Next.js) | Public pages, map and directory, seller profiles (good for search engines), checkout, the honor-box QR pages, seller setup (CSA, import, exports). |
| Mobile app | **Expo** (React Native), built and shipped with **EAS** | The in-the-field app: availability, voice listing, stand and market sales, packing lists, offline map. |
| Database and API | **Supabase Postgres** with **PostGIS** | One source of truth. Row-level security (RLS) means each user can only read and change what they're allowed to, whether the request comes from the web, the app or sync. |
| Auth | **Supabase Auth** | Email, Google, Apple and phone sign-in, one account across web and app. |
| Offline sync | **PowerSync** | Keeps a local SQLite copy of each user's data on the phone and syncs changes both ways. |
| Server logic | **Supabase Edge Functions** (plus Next.js route handlers where a page needs them) | Payments, Stripe webhooks, text messages, imports, scheduled emails, notifications. |
| Files and tiles | **Cloudflare R2** (public photos, map tiles) and **Supabase Storage** (private files) | R2 charges nothing for downloads, which matters for photos and maps. |
| Edge | **Cloudflare** | DNS, Turnstile on forms, Workers for tile serving and the "paste your website link" importer. |

---

## 2. Codebase layout

A single **Turborepo** monorepo, all TypeScript:

```
apps/
  web/        Next.js (App Router) → Vercel
  mobile/     Expo (Expo Router) → EAS Build / Submit / Update
packages/
  core/       shared types, Zod schemas, pricing and fee math, unit conversions
  db/         SQL migrations, RLS policies, generated Supabase types
  sync/       PowerSync schema and sync rules
  parser/     "say it / text it" listing parser (shared by app and SMS)
  ui/         shared design tokens (colors, type, spacing)
supabase/
  functions/  Edge Functions (stripe-webhook, sms-inbound, import, notify, ...)
workers/
  tiles/      Cloudflare Worker that serves PMTiles from R2
  link-import/ Cloudflare Worker that reads a farm's own website for claim/import
```

**Why one repo and one language:** a small team building 33 features in a month can't maintain two sets of business rules. The fee math, the listing parser and the validation rules are written once and used by the website, the app and the server.

**Why Expo and not two native apps:** one codebase for iOS and Android, native access to the microphone, location, camera and on-device speech, and over-the-air updates (EAS Update) so a bug fix doesn't wait on app review. The places where a native module is needed (on-device models, background sync) are supported through Expo's development builds.

---

## 3. Accounts and sign-in (features 1, 2)

**Supabase Auth** with:

| Method | Why | Notes |
|---|---|---|
| **Email** (magic link or 6-digit code, password optional) | Requested. Works for everyone. | Send auth emails through Resend as a custom SMTP provider so they don't land in spam. |
| **Google** | Requested. One tap for most Android users and many web users. | Native Google sign-in on Android and iOS, web redirect on the site. |
| **Apple** | **Added.** Apple's App Store rules expect an equivalent privacy-focused login (Sign in with Apple qualifies) whenever an app offers a third-party login like Google. Skipping it risks app review rejection. | Feature #1 already lists Apple sign-in. |
| **Phone number + text code** | **Added**, because feature #1 lists it and many rural sellers live on their phone, not email. It also links the account to the number used for "update by text." | Supabase phone auth with Twilio as the SMS provider. Add Turnstile and rate limits to stop SMS abuse (each code costs money). |

**Roles (feature 2).** One account can hold several roles. Roles are rows, not a single field:

- `profiles` (one per person) → `memberships` (person × seller account × role: owner, staff)
- `seller_accounts` with a `kind`: farm, stand, csa, gardener, restaurant_store, market
- A buyer role is implied for everyone.

The role choice picks the home screen. Permissions come from memberships and RLS, so a farm can later add a stand worker who can log sales but can't see payouts.

**Sessions offline.** The app keeps the Supabase session in secure storage and keeps working when the token can't refresh. PowerSync queues changes and uploads them once the session refreshes with signal.

---

## 4. Data model (Postgres + PostGIS)

Core tables, grouped by step. Not every column, just enough to show the shape.

**Foundations (1A)**

- `profiles`, `seller_accounts`, `memberships`
- `places`: every location on the map (farm, stand, honor box, CSA pickup spot, market, u-pick). Has a PostGIS `geography(Point)`, hours, `kind`, and `public_location`.
- `products` (a seller's catalog item: name, category, unit, default price, photo) and `catalog_items` (a shared list of common products like "eggs, dozen" so search and Restock alerts can match "peppers" to "bell peppers")
- `favorites`, `alert_subscriptions`, `events`, `reviews`, `review_flags`, `conversations`, `messages`
- `seasonality` (product × region × month) for "In season now"
- `draft_profiles` (seeded from USDA data, waiting to be claimed)

**Selling (1B)**

- `listings` (product × place × price × quantity × `status`: in stock, low, sold out). This is what the map shows as "fresh today."
- `orders` (one per seller per checkout), `order_items`, `checkouts` (the multi-seller cart), `pickup_windows`
- `payments`, `transfers`, `refunds` (mirrors of Stripe objects, written only by the webhook handler)
- `sales_log` (stand and market sales: cash, check, card, recorded offline)
- `stock_events` (append-only: +12 added, −3 sold), from which `listings.quantity` is computed

**Differentiators (1C)**

- `restock_lots` (a gardener's bulk lot), `restock_claims` (a buyer taking all or part), `restock_wants` (a buyer's standing alert: products × radius)
- `csa_programs`, `csa_share_types`, `csa_seasons`, `csa_memberships`, `csa_pickups` (per week: picked up, skipped, moved)
- `gift_cards`, `gift_card_ledger` (append-only balance changes)
- `imports`, `import_rows` (staged rows waiting for review)

**Key rules built into the database**

- **Every table has RLS.** Sellers see their own orders and customers. Customers see their own orders. Public data (profiles, listings, places) is readable by anyone.
- **Gardener privacy (feature 9).** A gardener's exact address lives in a private table. The public `places` row holds a point snapped to a rough grid (about a kilometer). The exact pickup address is revealed in the order only after a sale is confirmed.
- **Money is never edited, only appended.** Ledgers (`stock_events`, `gift_card_ledger`, `sales_log`) only take inserts. That makes offline sync safe and keeps an audit trail.
- **Every row created on a phone has a client-generated UUID**, so the same change sent twice is ignored instead of duplicated.

**Search (feature 7) and the directory (feature 8)** run on Postgres itself: full-text search with `pg_trgm` for typos, plus PostGIS distance and bounding-box queries. That covers launch-area volumes with no extra search service. If the directory grows into hundreds of thousands of listings with heavy traffic, Typesense or Meilisearch is the next step.

---

## 5. Offline-first sync (the core decision)

### What has to work offline

From the feature outline: availability updates, new listings, voice listing, stand and market sales, packing and pickup lists, CSA pickup lists, message drafts and Restock posts all **work offline**. Saved sellers, orders, CSA details, viewed profiles and the saved map area are **cached**. Checkout, payments and reviews are **online only**.

### Recommendation: PowerSync

**What it does:** PowerSync gives the app a real SQLite database on the phone. The app reads and writes locally, so it is instant and never waits on signal. PowerSync streams changes from Supabase Postgres down to each phone, and queues the phone's changes to upload when signal returns. It has an official Supabase integration and a React Native / Expo SDK.

**Why it fits better than the alternatives**

| Option | Verdict |
|---|---|
| **PowerSync** | **Recommended.** Built for Postgres and Supabase, works with RLS-style per-user "sync rules," has a persistent upload queue (which gives us the "3 updates will send" counter for free), and is open source with a hosted service. A self-hosted edition exists if costs or data ownership ever require it. |
| WatermelonDB + custom sync | Proven and free, but we would write and maintain the sync protocol, conflict handling and Supabase functions ourselves. Too much for a one-month build. |
| ElectricSQL | Good read-path sync from Postgres, but writes still need our own queue. Less complete for an offline-write-heavy app. |
| Plain Supabase client + cache | Not offline-first. Writes fail without signal. Ruled out. |

### How sync is scoped

Each phone only downloads what its user needs ("sync rules" / buckets):

- **Seller:** their seller accounts, places, products, listings, orders for the next two weeks, pickup and packing lists, CSA members and this season's pickups, Restock lots and claims, recent sales log.
- **Buyer:** their favorites (and those sellers' public profiles and listings), their orders, their CSA memberships and pickup details, gift card balances.
- **Map area:** public places and listings inside the saved area (see Maps).

### How conflicts are handled

Most offline conflicts disappear by modelling data the right way:

| Data | Rule |
|---|---|
| Stock counts | Never sent as "quantity = 9." Sent as events: "sold 3," "added 12." The server adds them up, so two phones selling at the same stand both count. |
| Availability status (in stock / low / sold out) | Last change wins, using the time it was made on the phone. |
| Sales log, Restock posts, message drafts | Append-only, so no conflicts. |
| Orders, payments, refunds | Server-owned. The phone can read them offline but can't change them offline, except marking an order picked up, which is a simple flag. |
| Profile and product edits | Last change wins per field. |

Uploads go through a Supabase Edge Function (or directly to Postgres under RLS), which validates each change with the same Zod schemas the app uses. A rejected change shows up in the app with a plain reason ("Price can't be negative") instead of disappearing.

### The "waiting to send" indicator

PowerSync exposes the upload queue, so the app always shows "3 updates will send when you're back online" with a tap-through list. This is the first offline rule in the feature outline and comes nearly free.

### Background sync

When the phone regains signal while the app is in the background, Expo's background task API triggers an upload. iOS limits how often this runs, so the app also syncs immediately on open.

---

## 6. Map and directory (features 6, 8, 10)

**Recommendation: MapLibre with Protomaps (PMTiles) served from Cloudflare R2.**

- **MapLibre** is the open-source map renderer: `maplibre-gl` on the web and `@maplibre/maplibre-react-native` in the app. No per-map-load fees.
- **Protomaps** packages OpenStreetMap data as a single PMTiles file. Put it on **R2** (no download fees) and serve it through a small **Cloudflare Worker**. This is a well-trodden setup and costs a few dollars a month instead of per-view pricing.
- **Offline maps:** the app downloads a regional extract (a county or a few counties) for the user's saved area, plus the places and listings in that area, so the map and directory both work with no signal.

**Why not Mapbox or Google Maps?** Both are excellent but bill per map load or per tile request, and their offline terms are restrictive. A map-centered app with rural users who download offline areas is exactly the pattern that makes those bills grow. Mapbox stays a fallback if the team wants its polished styles and is willing to pay.

**Geocoding ("type a town or ZIP").** Load the free US Census gazetteer (town and ZIP centroids) into Postgres, which handles feature 6 for free and works offline once cached. For exact seller addresses at setup, use a paid geocoder with a free tier (Geocodio, Stadia or Mapbox geocoding); volumes are small because only sellers enter addresses.

**"Open now"** is computed from each place's hours and time zone at query time. **"In season now"** joins the `seasonality` table with current listings in the user's area.

---

## 7. Payments (features 19–22, 30, 31)

### Recommendation: Stripe Connect

Stripe covers every Phase I payment feature in one provider: cards, Apple Pay, Google Pay, payouts to sellers' banks, a per-sale platform fee, subscriptions and installments for CSA shares, and payment links for the honor box. Square is the main alternative and is stronger for in-person hardware, but its marketplace (multi-seller payout) support is weaker. Stripe wins for a marketplace.

**Seller onboarding.** Sellers connect through Stripe's hosted onboarding (identity, bank account, tax info), so we never handle that data. Use connected accounts where Stripe hosts the dashboard and handles verification (the Express-style setup). Stripe changed some Express pricing and liability options in mid-2026, so confirm the account configuration and who carries negative balances with Stripe before launch.

**How each feature maps**

| Feature | How it works |
|---|---|
| **#20 One cart across sellers** | One payment from the customer, then **separate transfers** to each seller minus the platform fee (Stripe's "separate charges and transfers"). One `checkout` row, one `order` per seller. |
| **#21 Card payments and payouts** | Stripe Payment Element on the web and Stripe's React Native SDK in the app, with Apple Pay and Google Pay. Fee per sale via the transfer amount or application fee. Stripe pays sellers out on their schedule. |
| **#19 Order ahead, sell by weight** | For priced-by-weight items, place a hold for an estimate and capture the final amount at pickup. Card holds expire after about a week, so pickup windows should stay within that, or the order is charged at the estimate and adjusted with a partial refund. |
| **#22 Pay at an unattended stand** | Each stand gets a printable QR code pointing to `[appname].com/s/<stand-code>`. That page is part of the Next.js site, loads fast on a weak signal, needs no app or account, shows what's at the stand today and checks out with Apple Pay, Google Pay or card. The payment goes to the stand owner's connected account. |
| **#23 Stand and market sales log** | Cash and check sales are logged offline. Card-at-market in Phase I means the customer scans the same QR page with their own phone (needs signal). Tap to Pay on the seller's phone is a Phase 2 option. |
| **#30 CSA shares** | Pay in full: a one-time payment. Installments: a Stripe Billing subscription or subscription schedule with a fixed number of payments, money routed to the farm. Sliding scale: multiple prices on the same share type, chosen by the member. Skips and pickup changes live in our database, not Stripe. |
| **#31 Gift cards and gift shares** | Stripe has no gift-card product, so gift cards are our own ledger (`gift_cards` + `gift_card_ledger`). The buyer pays by card. Simplest launch rule: a gift card is for **one seller**, so the money can go to that seller right away and redemption just reduces the balance. A gift share is a CSA membership bought for someone else. Network-wide balances (the member wallet) are out of Phase I, and they raise stored-value and money-transmission questions that need a lawyer. |

**App store rules.** Apple and Google require their in-app payment systems for digital goods, but not for physical goods and real-world services like food. Stripe inside the app is allowed. The future **Farm Pro** subscription is a gray area if sold inside the app; selling it on the website avoids the question.

**Webhooks.** One Supabase Edge Function receives every Stripe event, verifies the signature, stores the event ID to skip duplicates, and updates `payments`, `orders`, `csa_memberships` and `gift_cards`. The app and website never mark something paid on their own.

**Card data** never touches our servers (Stripe's hosted fields), which keeps PCI compliance to the simplest self-assessment level.

---

## 8. Messages, notifications, email and text (features 11, 14, 18, 19, 28)

| Channel | Service | Used for |
|---|---|---|
| In-app chat (#14) | **Supabase Realtime** on the `messages` table | Buyer-to-seller messages. Drafts are saved locally offline. |
| Live stock on the map (#16) | **Supabase Realtime** | Map and profiles update when a seller marks something sold out. |
| Push (#11, #19, #28) | **Expo Push** (wraps Apple and Google push) | "Eggs are back at Miller's stand," pickup reminders, Restock alerts. |
| Email (#11, #19) | **Resend** | Weekly "what's fresh near you" digest, order confirmations, pickup reminders, auth emails. Resend works well with Next.js and React Email templates. Postmark is an equal alternative. |
| Text (#1, #18, #19, #28) | **Twilio** (Programmable Messaging, a registered 10DLC or toll-free number) | Sign-in codes, order and pickup texts, Restock alerts, and inbound "update by text." |

**Scheduled jobs** (weekly digest, pickup reminders, CSA weekly reminders, expiring holds) run with Supabase's `pg_cron` calling Edge Functions. Vercel Cron is an alternative but keeping jobs next to the data is simpler.

**Notification fan-out** goes through one `notify` Edge Function that checks each person's preferences and picks push, text or email. Text costs money per message, so it is opt-in and capped.

**Note on texts:** US carriers require business text numbers to be registered (10DLC or verified toll-free) before sending at volume. Registration can take one to three weeks, so **start it in week 1**.

### Update by text (#18)

1. A seller texts the app's number: "eggs sold out, tomatoes 20 lb $3".
2. Twilio forwards it to the `sms-inbound` Edge Function, which matches the phone number to a verified seller account.
3. The shared **`parser` package** (same code as voice listing, see below) turns it into structured updates.
4. Clear updates are applied and the seller gets a confirmation text ("Got it: eggs sold out; tomatoes 20 lb at $3/lb"). Anything unclear gets a one-line question back ("Which tomatoes: cherry or slicing? Reply 1 or 2").

---

## 9. "Say it to list it" and light, on-device automation (feature 17)

The vision is clear: no energy-hungry AI, nothing essential depending on a model, and never marketed as "AI." The design follows that in three layers, each optional on top of the one before.

**Layer 1, every phone: on-device dictation + a rules parser.**

- Speech to text uses the phone's built-in recognizer in **on-device mode** (Apple's speech framework with on-device recognition; Android's on-device speech recognizer). No audio leaves the phone. If a phone has no offline dictation, the recording is kept and transcribed when signal returns, which matches the feature outline.
- The text goes through the shared **`parser`**: a small grammar that understands numbers ("twelve dozen," "a dozen dozen"), units, prices ("three dollars a dozen," "$3"), status words ("sold out," "low"), and matches product names against the seller's own catalog with fuzzy matching. Missing prices default to last week's.
- The result is shown as an editable draft. The seller taps to post. Covers most real harvest lists and runs on any phone in milliseconds.

**Layer 2, newer phones: on-device language models, only for what the parser can't handle.**

- iPhones and iPads that support Apple Intelligence: Apple's **Foundation Models framework** (an on-device model of about 3 billion parameters, free and offline) with structured output, so the model fills in the same listing fields the parser does.
- Supported Android phones: **Gemini Nano** through Google's **ML Kit GenAI APIs** (on-device, offline).
- Used only when the parser's confidence is low. The output is always shown as a draft for the seller to check. Both need small native modules in the Expo app.

**Layer 3, cloud: none in Phase I.** Phase II's "texts become orders" can add a small decision model (such as Jev, once it's out of early access) for the order inbox, behind a switch the farmer controls.

**The compute ledger.** Log every server-side automation call per account from day one, even though Phase I makes almost none. That makes the vision's "see how much computing your account used, and turn it off" a simple page later.

---

## 10. Import and claim your farm (features 32, 33)

**Spreadsheet and platform import (#32)**

1. The seller uploads a CSV or Excel file (or a Square, Shopify, LFM, Local Line or Barn2Door export) on the website. The file goes to **private Supabase Storage**.
2. An `import` Edge Function detects the source from its column headers and applies a saved **mapping template** for that platform. Unknown files get a "match your columns" screen.
3. Rows land in `import_rows` as a **staging area**, with errors flagged per row.
4. The seller reviews and confirms. Only then are products, prices and customers created.
5. For anything that doesn't fit, our team uses an internal admin screen with the same staging area to fix it by hand (the "concierge" import).

**Imported customer lists** need care: we store them as the farm's contacts, not as app accounts, and don't email them on our own. The farm chooses whether to invite them.

**Claim your farm (#33)**

1. A seeding script loads public records from **USDA's local food directories** (CSAs, farmers markets, on-farm markets, food hubs) for launch areas into `draft_profiles`. Re-run monthly.
2. Draft profiles are visible on the map, marked "Unclaimed."
3. **Claiming** needs a check that the person runs the farm: a code sent to the email or phone number in the public record, or a manual review for anything else.
4. **"Paste your own website link"** sends the URL to the `link-import` Cloudflare Worker, which reads that page's title, description, photos, address and any structured data, and pre-fills the profile for review.
5. **LocalHarvest:** we never crawl or bulk-copy it. If a farm pastes its own LocalHarvest link, treat it like any other single page the farm points us to, fill in only the farm's own information, and have a lawyer confirm that this is acceptable before launch, per the caution in the vision.

---

## 11. Cloudflare's role, and one thing to avoid

| Use | Cloudflare product |
|---|---|
| DNS for the domain | Cloudflare DNS |
| Bot and spam protection on sign-up, contact, reviews, text-code requests | **Turnstile** (free, no puzzles for real people) |
| Public photos (products, profiles, reviews) | **R2**, uploaded straight from the phone or browser with short-lived signed upload URLs from an Edge Function |
| Image resizing | Cloudflare Images transformations on R2, or Vercel's image optimization for the website. Pick one; Cloudflare is cheaper at scale. |
| Map tiles | R2 + a Worker |
| Website link importer | A Worker |
| Inbound email (support@) | Cloudflare Email Routing |

**Avoid putting Cloudflare's proxy in front of Vercel.** Vercel runs its own CDN and firewall and recommends against an extra reverse proxy in front of it; doing so breaks caching and makes debugging harder. Point the website's DNS records at Vercel in **DNS-only** mode. Cloudflare still serves the asset subdomains (photos, tiles) directly.

---

## 12. Built with a light footprint

Farmers who care about the land are part of the audience, and the vision asks for an environmental sensitivity. The architecture already leans this way; these are the deliberate choices:

- **On-device first.** Dictation and listing drafts run on the phone. No cloud AI in Phase I.
- **Small, incremental sync.** Phones receive only changed rows, not full reloads, which also saves rural data plans.
- **Images sized on the phone** before upload (long edge about 1600px, modern formats), served resized.
- **Free, open map data** cached on the device, instead of repeated tile downloads.
- **Serverless everywhere,** so nothing runs idle overnight.
- **Region choice.** Host the Supabase project in a US region that matches the launch area. If carbon matters for marketing, Supabase runs on AWS, whose US-West (Oregon) region is commonly cited as among the lower-carbon AWS regions; confirm current figures before saying so publicly.
- **The compute ledger** (section 9) makes the footprint visible to farmers.

---

## 13. Security and privacy essentials

Not a full security design, just the decisions the architecture depends on:

- **Row-level security on every table**, tested with automated tests per role (buyer, seller owner, seller staff, gardener, admin).
- **Service-role keys** live only in Edge Functions and server code, never in the app or browser.
- **Gardener exact addresses** are private until a sale (section 4).
- **Card data** never touches our servers (section 7).
- **Rate limits and Turnstile** on anything that sends a text or email.
- **Data export (#26)** is a single Edge Function that bundles a seller's customers, products, orders and sales into CSV files, so the "your data is yours" promise (#4) is real from day one.
- **Account deletion** inside the app, which both app stores require.
- **Backups:** Supabase daily backups plus point-in-time recovery once there's real money moving.

---

## 14. Environments, delivery and monitoring

| Need | Tool |
|---|---|
| Source control and CI | GitHub + GitHub Actions (type check, tests, RLS tests, migrations check) |
| Website previews | Vercel preview deploy for every pull request |
| Database previews | Supabase branching (a throwaway database per pull request) or a shared staging project |
| App builds and store submission | EAS Build and EAS Submit |
| App hot fixes | EAS Update (over-the-air JavaScript updates) |
| Internal testing | TestFlight (iOS) and Play internal testing (Android) |
| Errors | Sentry on web, app and Edge Functions |
| Product analytics | PostHog (privacy-friendly, can self-host later) or Vercel Analytics for the website only |

Three environments: **local** (Supabase CLI), **staging**, **production**. Stripe and Twilio use test mode outside production.

---

## 15. Rough monthly cost at launch

List prices as of late 2026; check each before committing. Usage-based items depend on volume.

| Service | Plan | Approximate cost |
|---|---|---|
| Supabase | Pro | about $25/month plus usage |
| Vercel | Pro | about $20 per team member per month |
| PowerSync | Free tier to start, paid tier as users grow | $0 to start |
| Cloudflare | R2 + Workers + Turnstile | a few dollars a month at launch scale |
| Expo EAS | Free tier, or a paid plan for faster builds | $0–$99/month |
| Stripe | Per transaction | about 2.9% + 30¢ per card payment in the US, plus Connect fees per active seller account |
| Twilio | Per message + number + registration | about a cent per text plus one-time registration fees |
| Resend | Free tier, then paid | $0–$20/month |
| Apple and Google developer accounts | | $99/year Apple, $25 once Google |
| Sentry, PostHog | Free tiers | $0 to start |

**At launch, expect roughly $100–$250 a month before payment processing and text fees.**

---

## 16. Four-week build plan

Matches the three steps in the feature outline. Assumes a small team (two or three developers) working in parallel.

| Week | Focus | Ships |
|---|---|---|
| **Week 0 (before)** | Accounts and paperwork | Apple and Google developer accounts, Stripe platform account, **Twilio number registration**, domain, USDA data pull. |
| **Week 1** | Foundations (1A) | Monorepo, Supabase schema and RLS, auth (all four methods), roles, website content pages, places and seller profiles, search, map with Protomaps, PowerSync wired into the app with the "waiting to send" indicator. |
| **Week 2** | Selling basics (1B) | Products and listings, live availability, Stripe Connect onboarding, multi-seller cart and checkout, order ahead with pickup windows, honor-box QR pages, seller order dashboard, sales log offline. |
| **Week 3** | Differentiators (1C) | Restock lots, claims and alerts; CSA shares with installments and skips; gift cards; spreadsheet import with staging; USDA draft profiles and claiming; update by text. |
| **Week 4** | Polish and launch | Voice listing (layer 1, with layer 2 if time allows), favorites and weekly digest, reviews, messages, events, sales summary, data export, offline map downloads, store submission, testing in places with no signal. |

**Riskiest items, so start them early:** offline sync (week 1, not week 4), text-number registration (week 0), Stripe Connect onboarding flow and CSA installments, and app store review (submit a first build by the end of week 3).

---

## 17. Feature-to-architecture map

| # | Feature | Main pieces |
|---|---|---|
| 1 | Sign up and sign in | Supabase Auth (email, Google, Apple, phone via Twilio), Turnstile |
| 2 | Choose your role | `memberships`, `seller_accounts` |
| 3–5 | About, data promise, help | Next.js static pages; cached in the app |
| 6 | Set your location | Device location; Census gazetteer in Postgres |
| 7 | Search | Postgres full-text + trigram + PostGIS |
| 8 | Map and directory | MapLibre, Protomaps on R2, PostGIS, PowerSync for offline area |
| 9 | Seller profiles | `seller_accounts`, `places`, photos on R2; gardener location snapping |
| 10 | In season now | `seasonality` table |
| 11 | Favorites and alerts | `favorites`, `alert_subscriptions`, `notify` function, Resend, Expo Push |
| 12 | Events | `events` table |
| 13 | Reviews | `reviews` limited to verified buyers by RLS, `review_flags` |
| 14 | Messages | Supabase Realtime, local drafts |
| 15 | Product listings | `products`, `listings`, PowerSync |
| 16 | Live availability | `listings.status`, `stock_events`, Realtime |
| 17 | Say it to list it | On-device speech, `parser` package, optional Apple / Gemini Nano on-device models |
| 18 | Update by text | Twilio → `sms-inbound` function → `parser` |
| 19 | Order ahead | `orders`, `pickup_windows`, Stripe holds for weight-priced items |
| 20 | One cart across sellers | `checkouts`, Stripe separate charges and transfers |
| 21 | Card payments and payouts | Stripe Connect, Payment Element, React Native SDK |
| 22 | Pay at an unattended stand | Next.js QR pages, Stripe |
| 23 | Stand and market sales log | `sales_log`, `stock_events`, offline via PowerSync |
| 24 | Seller order dashboard | Synced orders and pick lists; printable web view |
| 25 | Sales summary | SQL views over orders and sales log |
| 26 | Export your data | Export Edge Function → CSV |
| 27 | Restock | `restock_lots`, `restock_claims`, PostGIS radius |
| 28 | Restock alerts | `restock_wants`, matching on insert, `notify` |
| 29 | Gardener selling basics | Content pages per state |
| 30 | CSA shares | `csa_*` tables, Stripe Billing installments |
| 31 | Gift cards and gift shares | `gift_cards` ledger, Stripe one-time payments |
| 32 | Import | Storage upload, `import` function, mapping templates, staging rows |
| 33 | Claim your farm | USDA seed script, `draft_profiles`, claim verification, `link-import` Worker |

---

## 18. Open decisions

1. **PowerSync hosted or self-hosted.** Recommend hosted for Phase I, with self-hosting as an exit plan that also supports the "your data is yours" message.
2. **Gift card scope.** Recommend one-seller gift cards only in Phase I. Network-wide balances need legal review first.
3. **Card payments at markets with no signal.** Out of Phase I. Stripe Terminal or Tap to Pay with offline mode is the Phase 2 path.
4. **Photos on R2 vs. Supabase Storage.** Recommend R2 for public photos (no download fees) and Supabase Storage for private files. Using only Supabase Storage is simpler and fine for the first few months if the team prefers one fewer service.
5. **LocalHarvest link import.** Needs a lawyer's view before launch.
6. **App name.** Everything above uses [AppName]. The domain, Twilio sender name, Stripe statement descriptor ("[APPNAME]*MILLERS FARM") and app store listings all need the final name, so pick it before week 0 paperwork.

---

## Sources

- Project research: [Feature outline - Phase I MVP](Feature%20outline%20-%20Phase%20I%20MVP.md); [Product vision](Product%20vision%20-%20the%20farm%20network%20app.md); [Local food marketplace software landscape](Local%20food%20marketplace%20software%20landscape.md).
- PowerSync: [Supabase + PowerSync guide](https://docs.powersync.com/integration-guides/supabase-+-powersync); [React Native and Expo SDK](https://docs.powersync.com/client-sdk-references/react-native-and-expo); [Expo blog: what synced in-app SQLite brings to Expo apps](https://expo.dev/blog/what-synced-in-app-sqlite-brings-to-expo-apps); alternative: [Supabase blog: offline-first with WatermelonDB](https://supabase.com/blog/react-native-offline-first-watermelon-db).
- Supabase Auth: [Sign in with Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple); [Phone login](https://supabase.com/docs/guides/auth/phone-login); [Twilio phone login](https://supabase.com/docs/guides/auth/phone-login/twilio).
- Stripe: [Connect charge types](https://docs.stripe.com/connect/charges); [Application fees](https://docs.stripe.com/connect/application-fees); [Express account pricing and negative balance change, June 2026](https://docs.stripe.com/changelog/dahlia/2026-06-24/express-connected-accounts-v1-stripe-owned-pricing-negative-balance-liability).
- Maps: [Protomaps PMTiles with MapLibre](https://docs.protomaps.com/pmtiles/maplibre); [Supabase blog: self-host maps with Protomaps](https://supabase.com/blog/self-host-maps-storage-protomaps); [Protomaps FAQ](https://protomaps.com/faq).
- On-device models: [ML Kit GenAI APIs](https://developers.google.com/ml-kit/genai); [Gemini Nano on Android](https://developer.android.com/ai/aicore); [Android blog on on-device inference, July 2026](https://android-developers.googleblog.com/2026/07/android-on-device-inference.html); Apple Foundation Models as described in the product vision.
- Expo: [SDK reference](https://docs.expo.dev/versions/latest/).
