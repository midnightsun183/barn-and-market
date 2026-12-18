# CLAUDE.md

Guidance for Claude Code in this repository.

## Project purpose

**Barn & Market** (working name, not final) is a marketplace and directory that connects small and family farms (under 500 acres) and backyard gardeners with shoppers and CSA members. We are the intermediary: many farms have no website, app or social media, so each farm's page on our site is its storefront (linking out when the farm has its own site). Phase I is a **US website only**: a mobile-first, installable web app with **no online payments** (shoppers reserve, then pay the farm directly). The Expo phone app and payments are Phase 2 and must plug in without backend rework.

Read `docs/PHASE-1-PLAN.md` (what and when) and `docs/PHASE-1-ENGINEERING.md` (how) first, then `docs/PROJECT-INFO.md`. These plans win where older docs disagree.

## Status

Release 1 (Find farms) and the reservations MVP (`docs/plans/MVP.md`: products, pickup times, stock, reserve for pickup, farm confirms, email at each step, pay at pickup) are built and tested locally; nothing is deployed. The MVP leaves out reminders, expiry, weekly schedules, photos, messages, CSA shares and payments (MVP.md section 5); decisions that differ from the plan are in MVP.md section 10. The code is set up for Cloudflare Workers (December 16), but no Cloudflare account is connected yet. Releases 2 and 3 aren't started. Differences from the plan are in `docs/PHASE-1-ENGINEERING.md` sections 16 (as built) and 17 (Cloudflare). A `.git` folder already exists; don't re-initialize it.

Run `pnpm dev:local` for the whole site with no accounts (`--worker` runs it in Cloudflare's runtime, on Linux or WSL), and `pnpm check` before finishing any change. After editing a migration, run `pnpm db:types`. After changing anything that runs on Cloudflare, also run `pnpm --filter @bam/web cf:build`.

## Folder map

```
CLAUDE.md                 this file
README.md                 short overview
TODOS.md                  follow-up and Phase 2 work
apps/web/                 website: pages, forms, sign-in, cron routes; worker.ts and wrangler.jsonc for Cloudflare
apps/mobile/              reserved for Phase 2
packages/domain/          rules, commands (the only writes), queries, notices, USDA parsing
packages/db/              migrations, access rules, generated types, test database
tooling/                  local setup (tooling/local), USDA and Census loading (tooling/usda-seed),
                          getrawmilk_scraper.py and its cache.sqlite3 (Corey's GetRawMilk.com export;
                          not used by the site, open question in PHASE-1-PLAN.md section 15)
docs/
  MANUAL-STEPS.md         steps and checks Corey does by hand (accounts, dashboards, tests)
  PHASE-1-PLAN.md         THE current plan: releases, product rules, errors
  PHASE-1-ENGINEERING.md  how it is built: permissions, data, tests, build order
  PROJECT-INFO.md         decisions: name, scope, stack, design rules, sourcing rules
  security/               security review log, dependency audit, security updates and TODO
  design/
    barn-and-market-home-v8-boutique.html   approved home page, desktop (draft 8)
    barn-and-market-home-v8-phone.html      approved home page, 390 px phone (draft 8)
  research/
    Website-only Phase I - features and technical spec.md   technical detail (PHASE-1-PLAN.md wins on conflicts)
    Technical architecture - website and app.md              full stack rationale (web + app)
    Feature outline - Phase I MVP.md                         33 Phase I features (web + app)
    Product vision - the farm network app.md                 long-term vision (ideation only)
    Local food marketplace software landscape.md            competitor report
    notes-lfm-landscape/                                     research notes behind the report
```

The research docs use "[AppName]" or "Furrow" as placeholders; both mean this product.

## Where specs live

- **What to build and when:** `docs/PHASE-1-PLAN.md`.
- **How to build it:** `docs/PHASE-1-ENGINEERING.md`.
- **Technical detail:** `docs/research/Website-only Phase I - features and technical spec.md`. Part 1 is the feature set by week; Part 2 is the technical spec (stack 2.2, monorepo layout 2.3, auth 2.5, data model 2.6, `/api/v1` 2.7, offline-lite 2.8, pages 2.14, security 2.15, testing 2.16, build plan 2.17, open decisions 2.19).
- **Look and feel:** the two v8 HTML mockups plus the design rules below. Pull exact tokens from the mockups' CSS.

## Stack

- TypeScript everywhere; **Turborepo + pnpm** workspaces.
- **Next.js** (App Router, RSC, Server Actions) on **Cloudflare Workers** through the OpenNext adapter (`apps/web/wrangler.jsonc`, `apps/web/worker.ts`). The database is reached through **Hyperdrive**, with a new connection set per request (`apps/web/lib/server.ts`). Scheduled jobs are Worker cron triggers listed in `apps/web/lib/schedule.ts`. Moved from Vercel on 2026-12-16.
- **Supabase**: Postgres + PostGIS, Auth (email OTP/magic link + Google OAuth), RLS on every table. No Realtime in Phase I. Migrations via Supabase CLI.
- Tailwind CSS; plain forms with server actions and Zod (shadcn/ui and React Hook Form weren't needed for Release 1); **Kysely** with types generated from the database.
- **MapLibre GL JS + Protomaps PMTiles** on Cloudflare R2, **Twilio** SMS, **Resend** + React Email, Cloudflare Turnstile, Serwist + IndexedDB (Dexie) for offline-lite.
- **Cloudflare** for DNS, hosting and map tiles. `SITE_ENV` (development | preview | production) replaces Vercel's environment flags. Don't add `export const runtime = "edge"`; Workers run the Node runtime.
- **No cloud AI in Phase I.** Voice listing = the phone keyboard's own dictation + the rules-based parser in `packages/domain`.
- Deferred to Phase 2: Stripe Connect and all online payments, Expo, PowerSync, Expo Push, Sign in with Apple, phone-code sign-in, on-device models.

## Architecture rules (protect these)

1. Monorepo with `apps/web` and a reserved, empty `apps/mobile`.
2. Two packages: `packages/domain` (rules, commands, parser, notices) and `packages/db` (migrations, access rules, generated types). Business rules never live in pages. Nothing in `packages/` imports from `apps/`; enforce with a lint boundary rule.
3. Every write goes through a domain command (Zod input schema + explicit `allow` rule + one transaction) as the limited `app_writer` role. The site logs in as `app_server` and switches to `app_reader` or `app_writer` inside each transaction. Supabase's browser roles (`anon`, `authenticated`) have no table rights at all; every read goes through the server.
4. `/api/v1` starts in Release 3 with only the endpoints the offline queue needs. It calls the same commands.
5. Sign-in uses cookies. Bearer tokens come with the Phase 2 app. RLS uses `app.user_id()`, which the server sets for each transaction.
6. Sync-ready schema: client-generated UUIDs, `updated_at` on every row, soft deletes, append-only stock history, `seller_account_id` on every seller-owned row.
7. Stock is counted per product and pickup date. Stock, order, history and notice are saved in one transaction. Notices are sent by a job, never inline.
8. Shareable URLs (`/s`, `/p`, `/orders`, `/csa`, `/q`) are stable forever; printed stand QR codes must keep working.
9. Service-role key only for auth and storage admin tasks that require it. Jobs and webhooks use commands.

## Design rules

- Match draft 8: paper `#F7F2EA`, rust `#9A3F22`, denim `#2E4A62` (as tints), mustard `#E9C46A`; **Fraunces** headings (light, italic accents), **Libre Franklin** body; thin rules, tinted panels, soft shadows. Demure, boutique, community-centric.
- **Keep the logo exactly as in the mockups.**
- No farm cliches: no default green, wheat icons or stock rustic imagery.
- No costume details: no script fonts, quilts, stars, ticking stripes or folksy slogans.
- The home page is the funnel for **both** shoppers and growers; "Buy food" and "Sell food" must be obvious on desktop and phone. Don't make it read like sales material.
- Mobile-first. Sellers use the site at the stand and in the field with poor signal.
- Keep design tokens in one plain TS file in `apps/web` so the app can reuse them later.

## Product and data rules

- Scope: small/family farms under 500 acres and backyard gardeners. No industrial agriculture.
- Don't scrape LocalHarvest. Seed draft profiles from USDA directories (`tooling/usda-seed`) or farm-provided links.
- Frame automation quietly; never market the product as "AI first".
- Gardener exact addresses stay private until the gardener accepts a reservation. Farms and CSAs are often homes too: follow the location rules in `docs/PHASE-1-PLAN.md` section 5.
- The USDA refresh must never overwrite claimed pages or restore removed ones.
- The product name is not final. Keep it in one config value so a rename is cheap.

## Conventions

- Ask before installing dependencies, running `git` commands that change history, or creating cloud resources (Cloudflare, Supabase, Stripe, Twilio).
- Never commit secrets; use `.env.local` and keep a `.env.example` up to date.
- Tests: Vitest for units and permission tests, on PGlite locally and on a Supabase test branch for race tests (`TEST_DATABASE_URL`); no Docker. Playwright on a phone-sized viewport is planned (`TODOS.md` 3e).
- Keep docs in `docs/` current when a decision changes, especially `docs/PROJECT-INFO.md`.

## Next steps

1. Finish the P1 items in `TODOS.md` and follow "Go live" in `README.md`. Corey creates the accounts (Supabase Pro, Cloudflare Workers Paid).
2. Run the tests on a real Supabase branch. The race tests prove nothing on the local database, which has one connection.
3. Release 2, in the order given in `docs/PHASE-1-ENGINEERING.md` section 12.

Open decisions to raise with Corey before they block work: photos on R2 vs Supabase Storage, the final product name (needed for domain and Twilio sender), and whether GetRawMilk.com data has any use (`docs/PHASE-1-PLAN.md` section 15). oRPC vs ts-rest waits for Release 3.
