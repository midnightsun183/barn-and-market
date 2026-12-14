# CLAUDE.md

Guidance for Claude Code in this repository.

## Project purpose

**Barn & Market** (working name, not final) is a marketplace and directory that connects small and family farms (under 500 acres) and backyard gardeners with shoppers and CSA members. We are the intermediary: many farms have no website, app or social media, so each farm's page on our site is its storefront (linking out when the farm has its own site). Phase I is a **website-only**, mobile-first, installable web app; an Expo phone app follows later and must plug in without backend rework.

Read `docs/PROJECT-INFO.md` first. It records every decision so far.

## Status

Planning is done; no code exists yet. The repo contains docs and design mockups only. A `.git` folder already exists; don't re-initialize it.

## Folder map

```
CLAUDE.md                 this file
README.md                 short overview
docs/
  PROJECT-INFO.md         decisions: name, scope, stack, design rules, sourcing rules
  design/
    barn-and-market-home-v8-boutique.html   approved home page, desktop (draft 8)
    barn-and-market-home-v8-phone.html      approved home page, 390 px phone (draft 8)
  research/
    Website-only Phase I - features and technical spec.md   THE build spec (start here for code)
    Technical architecture - website and app.md              full stack rationale (web + app)
    Feature outline - Phase I MVP.md                         33 Phase I features (web + app)
    Product vision - the farm network app.md                 long-term vision (ideation only)
    Local food marketplace software landscape.md            competitor report
    notes-lfm-landscape/                                     research notes behind the report
```

The research docs use "[AppName]" or "Furrow" as placeholders; both mean this product.

## Where specs live

- **What to build and how:** `docs/research/Website-only Phase I - features and technical spec.md`. Part 1 is the feature set by week; Part 2 is the technical spec (stack 2.2, monorepo layout 2.3, auth 2.5, data model 2.6, `/api/v1` 2.7, offline-lite 2.8, pages 2.14, security 2.15, testing 2.16, build plan 2.17, open decisions 2.19).
- **Look and feel:** the two v8 HTML mockups plus the design rules below. Pull exact tokens from the mockups' CSS.

## Stack

- TypeScript everywhere; **Turborepo + pnpm** workspaces.
- **Next.js** (App Router, RSC, Server Actions) on **Vercel**.
- **Supabase**: Postgres + PostGIS, Auth (email OTP/magic link + Google OAuth), Realtime, RLS on every table. Migrations via Supabase CLI.
- Tailwind CSS + shadcn/ui; React Hook Form + Zod; TanStack Query; Drizzle or Kysely (open decision).
- **Stripe Connect**, **MapLibre GL JS + Protomaps PMTiles** on Cloudflare R2, **Twilio** SMS, **Resend** + React Email, Cloudflare Turnstile, Serwist + IndexedDB (Dexie) for offline-lite.
- **Cloudflare DNS-only** for the website. Never proxy Vercel through Cloudflare.
- **No cloud AI in Phase I.** Voice listing = the phone keyboard's own dictation + the rules-based `packages/parser`.
- Deferred to the app phase: Expo, PowerSync, Expo Push, Sign in with Apple, phone-code sign-in, on-device models.

## Architecture rules (protect these)

1. Monorepo with `apps/web` and a reserved, empty `apps/mobile`.
2. Business rules live in `packages/*` (core, domain, contracts, api-client, db, parser, notify, emails, ui-tokens, config), never in pages. Nothing in `packages/` imports from `apps/`; enforce with a lint boundary rule.
3. Every write goes through a domain command (Zod input schema + auth check + DB transaction). Server Actions and `/api/v1` call the same commands. No direct DB writes from components.
4. `/api/v1` is versioned, typed with shared Zod schemas, documented as OpenAPI and tested from week 1.
5. Auth accepts cookies (web) and `Authorization: Bearer` (future app). RLS uses `auth.uid()`.
6. Sync-ready schema: client-generated UUIDs, `updated_at` on every row, soft deletes, append-only ledgers for stock and money, `seller_account_id` on every seller-owned row.
7. Notifications go through one `notify` router (email, SMS, push stub).
8. Shareable URLs (`/s`, `/p`, `/orders`, `/csa`, `/q`) are stable forever; printed stand QR codes must keep working.
9. Service-role key only in webhooks, cron and admin code. Card data never touches our servers.

## Design rules

- Match draft 8: paper `#F7F2EA`, rust `#9A3F22`, denim `#2E4A62` (as tints), mustard `#E9C46A`; **Fraunces** headings (light, italic accents), **Libre Franklin** body; thin rules, tinted panels, soft shadows. Demure, boutique, community-centric.
- **Keep the logo exactly as in the mockups.**
- No farm cliches: no default green, wheat icons or stock rustic imagery.
- No costume details: no script fonts, quilts, stars, ticking stripes or folksy slogans.
- The home page is the funnel for **both** shoppers and growers; "Buy food" and "Sell food" must be obvious on desktop and phone. Don't make it read like sales material.
- Mobile-first. Sellers use the site at the stand and in the field with poor signal.
- Put design tokens in `packages/ui-tokens` as plain TS so the app can reuse them.

## Product and data rules

- Scope: small/family farms under 500 acres and backyard gardeners. No industrial agriculture.
- Don't scrape LocalHarvest. Seed draft profiles from USDA directories (`tooling/usda-seed`) or farm-provided links.
- Frame automation quietly; never market the product as "AI first".
- Gardener exact addresses stay private until a paid order.
- The product name is not final. Keep it in one config value so a rename is cheap.

## Conventions

- Ask before installing dependencies, running `git` commands that change history, or creating cloud resources (Vercel, Supabase, Stripe, Twilio, Cloudflare).
- Never commit secrets; use `.env.local` and keep a `.env.example` up to date.
- Tests: Vitest for units, RLS tests against local Supabase, Playwright on a phone-sized viewport for seller flows.
- Keep docs in `docs/` current when a decision changes, especially `docs/PROJECT-INFO.md`.

## Next steps

1. **Scaffold the monorepo** per spec section 2.3: Turborepo + pnpm, `apps/web` (Next.js App Router, Tailwind, shadcn/ui), reserved `apps/mobile`, and the `packages/*` set with the boundary lint rule.
2. **Supabase locally**: Supabase CLI project in `packages/db`, first migrations for users/roles, seller accounts, places and profiles with RLS and RLS tests; generated types.
3. **Auth**: email OTP/magic link and Google via `@supabase/ssr`; Bearer token support in the API layer.
4. **Design tokens and home page**: port the v8 palette and type into `packages/ui-tokens` and Tailwind, then build `/` from the v8 desktop and phone mockups.
5. **`/api/v1` skeleton**: pick oRPC or ts-rest (open decision 2.19), add contracts, OpenAPI output and idempotency keys.
6. **CI**: GitHub Actions for typecheck, lint, Vitest, RLS tests and the OpenAPI diff.
7. Then follow the week-by-week plan in spec section 2.17.

Open decisions to raise with Corey before they block work: oRPC vs ts-rest, Drizzle vs Kysely, photos on R2 vs Supabase Storage, and the final product name (needed for domain, Twilio sender and Stripe descriptor).
