# Barn & Market: project decisions

*Captured December 14, 2026 from the project's planning work. This is the running record of what has been decided and why. Update it when a decision changes.*

## What we're building

A website (and later a phone app) that connects small and family farms, backyard gardeners and the people who buy from them. We act as the intermediary: many CSAs and farm stands have no website, app or social media, so each farm's page on our site works as its storefront. If a farm has its own site, its page links out to it.

- **Who it serves:** shoppers and CSA members on one side; growers (farms and gardeners) on the other. Backyard gardeners can also sell surplus in bulk to stands and farms.
- **Scope:** small and family farms under 500 acres, plus backyard gardeners. Industrial and monoculture agriculture is out of scope.
- **Tone of the product:** quiet automation, not "AI first". Farmers care about environmental impact. Offline-friendly, because many farms have poor signal.

## Name

- **"Barn & Market" is a working name, not final.**
- Naming criteria: the exact .com matters most (and .app should be free too); one or two real words, easy to spell exactly as it sounds; no lookalikes of apps with a real footprint (check the App Store and Google Play); makes sense to both growers and shoppers. "get/join" prefixes don't count. When pairing words, pair matching kinds of nouns (thing + thing).
- barnandmarket.com, marketandbarn.com and barnandmarket.app were open on Dec 13, 2026. A USPTO trademark search has not been done yet.

## Phase plan

**Current plan: [`PHASE-1-PLAN.md`](PHASE-1-PLAN.md). How it is built: [`PHASE-1-ENGINEERING.md`](PHASE-1-ENGINEERING.md). Follow-up work: [`../TODOS.md`](../TODOS.md).** Updated December 14, 2026 after the plan review, and December 16, 2026 for Release 1 and the move to Cloudflare.

- **Status (December 16, 2026):** Release 1 (find farms) is built and tested on a local computer. It isn't live; launch waits on accounts, legal terms, USDA permission and the final name.
- **Phase I is a US website only:** a mobile-first, installable web app (PWA). The Expo (React Native) iOS/Android app is Phase 2.
- **No online payments in Phase I.** Shoppers reserve or join a CSA on the site and pay the farm directly (cash, PayPal or whatever the farm accepts). Stripe, payouts and our fee are Phase 2.
- **Worldwide is the long-term goal;** the US comes first. Tompkins County, NY in the mockups is placeholder text.
- **Three releases** (estimates): find farms (mid-February 2027), reserve and join CSAs (mid-April), grow the network (mid-June).
- **Built by** Corey with Claude Code.
- **Stock** is counted per pickup date and can repeat weekly. Outside inventory apps come in Phase 2 and 3.
- **Stock shown on a page updates on reload,** and is always checked at checkout.
- **Market organizer tools** are in Release 3, after its other features.
- **Testing** uses Supabase test databases and the local PGlite database, not Docker.
- The app plugs in later through one monorepo, a shared domain package, a small `/api/v1` that starts in Release 3, one Supabase Auth project, and a sync-ready schema (client UUIDs, soft deletes, `updated_at`, `seller_account_id`, append-only ledgers).
- Deferred from Phase I: online payments, gift cards, text-to-order inbox, SNAP, wallet / large prepaid programs, offline card payments, full analytics, paperwork features (phase 2).
- Technical detail: `research/Website-only Phase I - features and technical spec.md`. Where it disagrees with `PHASE-1-PLAN.md`, the plan wins.

## Stack (chosen)

| Area | Choice |
|---|---|
| Web | Next.js (App Router) on **Cloudflare Workers** (OpenNext adapter), database through Hyperdrive. Corey chose this over Vercel on December 16, 2026. |
| Database and auth | **Supabase** (Postgres + PostGIS), no Realtime in Phase I; sign-in with **email and Google** |
| DNS | **Cloudflare** |
| Local development | `pnpm dev:local`: PGlite (Postgres and PostGIS in Node) and a stand-in for sign-in, so no accounts or Docker |
| Payments (Phase 2) | Stripe Connect as the starting point; PayPal and other processors to be reviewed |
| Maps | MapLibre GL JS + Protomaps PMTiles on Cloudflare R2 |
| SMS | Twilio |
| Email | Resend + React Email |
| Later (app phase) | Expo, PowerSync, Expo Push, Sign in with Apple, phone-code sign-in |

- **No cloud AI in Phase I.** "Say or type it to list it" uses the phone's own keyboard dictation plus a rules-based parser. Optional on-device models (Apple Foundation Models, Gemini Nano) only in the app phase.
- Details and rationale: `research/Technical architecture - website and app.md`.

## Design direction (draft 8, approved)

- Reference mockups: `design/barn-and-market-home-v8-boutique.html` (desktop) and `design/barn-and-market-home-v8-phone.html` (390 px phone). Earlier drafts 1 to 7 are superseded and were not copied here.
- Feel: demure, boutique, community-centric. People join markets and CSAs to be part of a community and connected to local agriculture.
- Palette: paper `#F7F2EA` ground, rust `#9A3F22` accent, denim `#2E4A62` (grower side, used as tints, not solid blocks), mustard `#E9C46A`.
- Type: **Fraunces** headings (light weight, italic accents), **Libre Franklin** body. Thin rules, tinted panels, soft shadows.
- **Keep the logo unchanged:** butter circle, ink barn arch, persimmon door, Fraunces wordmark with an italic persimmon "&".
- **No farm cliches:** no default green, no wheat icons, no stock rustic imagery.
- **No costume details:** no script fonts, quilt strips, stars, ticking stripes or folksy slogans.
- The **home page is the funnel for both shoppers and growers**; each must instantly see where to go ("Buy food" / "Sell food"). It should not read as sales material.
- Phone layout: icon header with menu, stacked path panels, swipeable growers row, sticky bottom "Buy food | Sell food" bar.

## Data and sourcing rules

- **Don't scrape LocalHarvest.** Its terms bar copying listings. Seed draft farm profiles from USDA directories or links farms provide.
- **Many farms and CSAs are also homes.** Unclaimed USDA farm and CSA pages show the town only and offer a removal link. Each claimed seller chooses how much of its location to show.
- **Gardener addresses** are shown only after the gardener accepts a reservation.

## Money

- **Phase I earns no sales income.** Farms are paid directly.
- **Planned Phase 2 fee:** 3% plus actual card cost, paid by the farm, with farms paid 24 hours after pickup.
- Longer term: freemium plus a mix of revenue streams.
