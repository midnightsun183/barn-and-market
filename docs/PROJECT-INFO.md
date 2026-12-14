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

- **Phase I is website-only:** a mobile-first, installable web app (PWA). The Expo (React Native) iOS/Android app comes later.
- The app plugs in later through seams built now: one monorepo, a shared domain package, a versioned `/api/v1` that the website itself uses for every change, one Supabase Auth project accepting cookies and Bearer tokens, and a sync-ready schema (client UUIDs, soft deletes, `updated_at`, `seller_account_id`, append-only ledgers).
- Deferred from Phase I: text-to-order inbox, SNAP, wallet / large prepaid programs, offline card payments, full analytics, paperwork features (phase 2).
- Full spec: `research/Website-only Phase I - features and technical spec.md`.

## Stack (chosen)

| Area | Choice |
|---|---|
| Web | Next.js (App Router) on **Vercel** |
| Database, auth, realtime | **Supabase** (Postgres + PostGIS); sign-in with **email and Google** |
| DNS | **Cloudflare**, website records **DNS-only**. Don't proxy Vercel through Cloudflare. |
| Payments | Stripe Connect |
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

## Money

- Freemium plus a mix of revenue streams. Pricing details are in the feature outline and spec.
