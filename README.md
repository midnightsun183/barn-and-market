# Barn & Market

*Working name, not final.*

A mobile-first website that connects small and family farms, backyard gardeners and the people who buy from them: farm stands, CSA shares, market pre-orders and grower-to-grower restock. A phone app follows in a later phase.

Release 1 (Find farms) is built and works on a local computer. It is set up for Cloudflare Workers but hasn't been deployed or run on a real Supabase database yet. Releases 2 and 3 aren't started.

## Try it

You need Node 24 and pnpm 10. No accounts or Docker. Works from PowerShell on Windows, or from Linux. In WSL, use a Linux folder such as `~/barn-and-market`; from `/mnt/c` it is very slow.

```
pnpm install
pnpm dev:local                          # the site, with made-up farms, at localhost:3000
pnpm dev:local --admin=you@example.test # the same, and that person can open /admin
pnpm dev:local --fresh                  # start over with an empty database
pnpm dev:local --worker                 # the same, in Cloudflare's own runtime (slower; Linux or WSL)
pnpm check                              # lint, types and tests
```

Sign in with any email. The code is always 123456. Emails are printed in the terminal.

## Go live

The site runs on Cloudflare Workers, through the OpenNext adapter. It reaches the database through Cloudflare Hyperdrive.

1. Create a Supabase project and run the SQL files in `packages/db/supabase/migrations` in order (`supabase db push`).
2. In the Supabase SQL editor, give the website its login: `alter role app_server with login password '...';`. Put that login in `DATABASE_URL` too; the seed tools below use it.
3. In Supabase Auth, set up an email sender, add your site's `/auth/callback` address, and put `{{ .Token }}` in both the "Magic Link" and "Confirm signup" emails so they show a code.
4. Connect the database to Cloudflare. Use Supabase's **Direct connection** string with the `app_server` login. Hyperdrive does the pooling, so don't use Supabase's poolers. Caching stays off, because what someone may read depends on who they are:
   `pnpm --filter @bam/web exec wrangler hyperdrive create barn-and-market-db --caching-disabled --connection-string="postgres://app_server:...@db.<project>.supabase.co:5432/postgres"`
   Paste the id it prints into `apps/web/wrangler.jsonc`.
5. In Cloudflare, under Workers, connect this GitHub repository and set:
   - Root directory: `apps/web`
   - Build command: `pnpm cf:build`
   - Deploy command: `pnpm cf:deploy`
   - Build variables: every `NEXT_PUBLIC_` value from `.env.example`. They are built into the pages.
   - Leave "Enable Preview Builds" off until there is a test database. Otherwise other branches deploy against live data.

   If the build log says `wrangler: not found`, the root directory isn't `apps/web` yet. The Worker's name must match `name` in `wrangler.jsonc`. It needs the Workers Paid plan ($5 a month): the free plan allows 10 ms of computing per request, which these pages exceed.
6. Under the Worker's Settings, add each value from `.env.example` except `DATABASE_URL` and `SITE_ENV`. Mark the secret ones (`APP_SECRET`, `CRON_SECRET`, `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`) as secrets. Add the `NEXT_PUBLIC_` values here as well; the server reads them while running. Then add your domain under Domains & Routes.
7. Load towns, then farms: `pnpm seed:towns <folder>` and `pnpm seed:usda <file> <directory> --write`. Both explain where to get the files.
8. Make yourself an admin: sign in once, then `insert into admins (profile_id) select id from auth.users where email = '...';`.
9. Point an uptime monitor at `/api/health`.
10. Run the tests against a Supabase test branch with `TEST_DATABASE_URL=... pnpm test`. Only a real database can prove that two people acting at once are handled.

Before launch, finish the P1 items in `TODOS.md`.

## What's here

- `apps/web`: the website. `packages/domain`: rules and commands. `packages/db`: database. `tooling`: local setup and data loading
- `docs/PHASE-1-PLAN.md`: the current Phase 1 plan (start here)
- `docs/PHASE-1-ENGINEERING.md`: how Phase 1 is built
- `TODOS.md`: follow-up and Phase 2 work
- `docs/PROJECT-INFO.md`: decisions made so far (name, scope, stack, design rules)
- `docs/research/`: product vision, Phase I feature outline, technical architecture, the website-only Phase I spec, and the competitor landscape (with notes)
- `docs/design/`: approved home page mockups (draft 8). Open the HTML files in a browser.
- `CLAUDE.md`: guidance for Claude Code working in this repo

## Stack

Next.js on Cloudflare Workers (OpenNext), Supabase (Postgres, Auth with email and Google) reached through Cloudflare Hyperdrive, Cloudflare DNS, MapLibre + Protomaps, Twilio, Resend. TypeScript monorepo (Turborepo + pnpm). Stripe Connect and the phone apps are Phase 2. See `docs/research/Website-only Phase I - features and technical spec.md`.
