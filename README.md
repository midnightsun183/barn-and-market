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

1. [X] Create a Supabase project and run the SQL files in `packages/db/supabase/migrations` in order, oldest first (`supabase db push`, or paste each file into the Supabase SQL editor).
2. [X] Give the website its own database login. The SQL files create a user called `app_server`, but it can't sign in until you give it a password. Make up a **new** password just for this, using letters and numbers only (symbols break connection strings). It is not your Supabase account password or the database password you chose when creating the project. Keep it in your password manager. Then run this in the Supabase SQL editor:
    `alter role app_server with login password 'YourNewPassword';`
3. [X] Put that login in `DATABASE_URL` in `apps/web/.env.local`; `pnpm dev` and the seed tools use it. In Supabase, click **Connect**, choose **Direct connection**, and open the **.env** tab. Supabase never shows `app_server`, so change the start of the string yourself:

    - Supabase shows: `postgresql://postgres:[YOUR-PASSWORD]@db.<project>.supabase.co:5432/postgres`
    - You write: `postgresql://app_server:YourNewPassword@db.<project>.supabase.co:5432/postgres`

    The direct address uses IPv6, which many home connections lack. If your computer can't reach it, use the **Session pooler** string in `.env.local` instead, with the user changed from `postgres.<project>` to `app_server.<project>` (keep the dot). Don't buy the IPv4 add-on. Cloudflare still gets the direct string in step 5.
4. [ ] Set up sign-in emails in Supabase. People sign in by typing their email, getting a 6-digit code by email, and typing the code in. Supabase sends that email, so it needs three things. All are in the Supabase dashboard under **Authentication**.

    1. [X] **Tell Supabase where your site lives.** Open **URL Configuration**. Set **Site URL** to `https://barnandmarket.com`. Under **Redirect URLs**, add `https://barnandmarket.com/auth/callback` and `http://localhost:3000/auth/callback` (the second one is for testing on your own computer). Supabase only sends people back to addresses on this list, which stops anyone from using your sign-in to bounce people to another site. Google sign-in needs it too.
    2. [ ] **Make the emails show a code instead of a link.** Open **Emails**, then **Templates**. Edit two templates, **Magic Link** and **Confirm signup** (new people get the second one, returning people get the first). In each, replace the body with something like:

        ```HTML
        <h2>Your Barn & Market sign-in code</h2>
        <p>Enter this code to sign in: <strong>{{ .Token }}</strong></p>
        <p>It expires in one hour. If you didn't ask for it, you can ignore this email.</p>
        ```

        `{{ .Token }}` is where Supabase puts the code. Keep it exactly as written, braces included, and save each template. Also set **Email OTP Length** to 6 (under **Sign In / Providers**, then **Email**). New projects default to 8. The sign-in box accepts any length Supabase sends (6 to 10 digits), but 6 is easier to type.
    3. [ ] **Give Supabase a real email sender.** Supabase's built-in sender only sends 2 emails an hour, and only to people on your Supabase team, so other people can't sign in until this is done. You can skip it while you are the only tester. We use Resend (it also sends the site's other emails, `RESEND_API_KEY`):

        1. [ ] Create a free account at resend.com. Under **Domains**, add a subdomain such as `mail.barnandmarket.com`. Resend lists a few DNS records. Add them in Cloudflare under your domain's **DNS** (Resend can add them for you if you sign in to Cloudflare from that page). Wait until Resend shows the domain as verified.
        2. [ ] In Resend, open **Integrations**, click **Connect to Supabase**, choose this project and your domain, and set the sender to something like `Barn & Market <hello@mail.barnandmarket.com>`. Resend fills in Supabase's SMTP settings for you. (By hand, they are under **Authentication**, then **Emails**, then **SMTP Settings**.)
        3. [ ] Check **Authentication**, then **Rate Limits**. With your own sender, Supabase allows about 30 emails an hour; raise it if more people will be signing in.
        4. [ ] Test it: run the site, sign in with an email that isn't on your Supabase team, and check that a 6-digit code arrives.
    4. [ ] **Turn on Google sign-in.** The "Continue with Google" button stays hidden until this is done.

        1. [X] In the [Google Cloud console](https://console.cloud.google.com/), create a project (for example "Barn & Market"), then open **Google Auth Platform**.
        2. [X] **Branding:** app name "Barn & Market", your support email, home page `https://barnandmarket.com`, privacy policy `https://barnandmarket.com/privacy`, terms `https://barnandmarket.com/terms`. Under **Authorized domains**, add `barnandmarket.com` and `<project>.supabase.co` (your project id from the Supabase address).
        3. [X] **Audience:** choose **External**. While it says **Testing**, only the Google accounts you list under **Test users** can sign in, so add yours. Click **Publish app** when you go live. We only ask for name, email and picture, so Google doesn't need to review the app's access. Until Google verifies the branding (**Branding**, then **Verify branding**), its sign-in screen may name your Supabase address instead of Barn & Market.
        4. [X] **Data Access:** keep only `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. Don't add others.
        5. [X] **Clients**, then **Create client**, type **Web application**. **Authorized JavaScript origins:** `https://barnandmarket.com` and `http://localhost:3000`. **Authorized redirect URIs:** the **Callback URL** shown on Supabase's Google page in the next step (`https://<project>.supabase.co/auth/v1/callback`). Copy the client ID and secret.
        6. [X] In Supabase, open **Authentication**, then **Sign In / Providers**, then **Google**. Turn it on, paste the client ID and secret, and save. Leave "Skip nonce checks" off.
        7. [X] Set `GOOGLE_SIGN_IN=1` in `apps/web/.env.local` and restart the site. Cloudflare gets it in step 7.
        8. [ ] Test it: open `/sign-in?next=/sell`, click **Continue with Google**, choose your account, and check that you come back signed in. New people see the "What do you do?" page first, then `/sell`. Then sign out, sign in with a code sent to the same Gmail address, and check that you land in the same account (Supabase links them because Google has confirmed the address).

        If Google shows "redirect_uri_mismatch", the redirect URI in substep 5 doesn't match Supabase's Callback URL exactly. If you land on `https://barnandmarket.com` instead of your own computer, `http://localhost:3000/auth/callback` is missing from Supabase's Redirect URLs (substep 1 of step 4).
5. [ ] Connect the database to Cloudflare. Sign in first with `pnpm --filter @bam/web exec wrangler login`. Then run this as one line (it works in PowerShell too), with your `app_server` password and your project id from the Supabase address:
    `pnpm --filter @bam/web exec wrangler hyperdrive create barn-and-market-db --caching-disabled --connection-string="postgres://app_server:YourNewPassword@db.<project>.supabase.co:5432/postgres"`

    Use the **Direct connection** string: Hyperdrive does the pooling, so don't use Supabase's poolers. Caching stays off, because what someone may read depends on who they are. Paste the `id` it prints over `PASTE_HYPERDRIVE_ID` in `apps/web/wrangler.jsonc`.

    If it says **"Invalid database credentials" (code 2013)**, Cloudflare reached the database but the login failed. Step 2 wasn't run, or the password doesn't match. Run `select rolname, rolcanlogin from pg_roles where rolname = 'app_server';` (it should show one row), run step 2 again with a fresh password, then retry. A `"wrangler" not found` line after that error is just pnpm repeating the failure.
6. [ ] In Cloudflare, under Workers, connect this GitHub repository and set:

    1. [X] Root directory: `apps/web`
    2. [X] Build command: `pnpm cf:build`
    3. [X] Deploy command: `pnpm cf:deploy`
    4. [X] Build variables: every `NEXT_PUBLIC_` value from `.env.example`. They are built into the pages. Leave `NEXT_PUBLIC_TILES_URL` blank until the map is set up (`TODOS.md` 3c); without it, search shows a list instead of a map, at no cost.
    5. [ ] Leave "Enable Preview Builds" off until there is a test database. Otherwise other branches deploy against live data.

    If the build log says `wrangler: not found`, the root directory isn't `apps/web` yet. The Worker's name must match `name` in `wrangler.jsonc`. It needs the Workers Paid plan ($5 a month): the free plan allows 10 ms of computing per request, which these pages exceed.

7. Under the Worker's Settings, add each value from `.env.example` except `DATABASE_URL` and `SITE_ENV`. Mark the secret ones (`APP_SECRET`, `CRON_SECRET`, `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`) as secrets. Add the `NEXT_PUBLIC_` values here as well; the server reads them while running. `SITE_ENV`, `SITE_URL` and `GOOGLE_SIGN_IN` come from `apps/web/wrangler.jsonc`, which keeps the dashboard's other variables on each deploy (`keep_vars`). Then add your domain under Domains & Routes.
8. Load towns, then farms: `pnpm seed:towns <folder>` and `pnpm seed:usda <file> <directory> --write`. Both explain where to get the files.
9. Make yourself an admin: sign in once, then `insert into admins (profile_id) select id from auth.users where email = '...';`.
10. Point an uptime monitor at `/api/health`.
11. Run the tests against a Supabase test branch with `TEST_DATABASE_URL=... pnpm test`. Only a real database can prove that two people acting at once are handled.

Before launch, finish the P1 items in `TODOS.md`. Everything left to do by hand, with checks, is in `docs/MANUAL-STEPS.md`.

## What's here

- `apps/web`: the website. `packages/domain`: rules and commands. `packages/db`: database. `tooling`: local setup and data loading
- `docs/PHASE-1-PLAN.md`: the current Phase 1 plan (start here)
- `docs/PHASE-1-ENGINEERING.md`: how Phase 1 is built
- `TODOS.md`: follow-up and Phase 2 work
- `docs/MANUAL-STEPS.md`: the steps and checks Corey does by hand, in order
- `docs/PROJECT-INFO.md`: decisions made so far (name, scope, stack, design rules)
- `docs/research/`: product vision, Phase I feature outline, technical architecture, the website-only Phase I spec, and the competitor landscape (with notes)
- `docs/design/`: approved home page mockups (draft 8). Open the HTML files in a browser.
- `CLAUDE.md`: guidance for Claude Code working in this repo

## Stack

Next.js on Cloudflare Workers (OpenNext), Supabase (Postgres, Auth with email and Google) reached through Cloudflare Hyperdrive, Cloudflare DNS, MapLibre + Protomaps, Twilio, Resend. TypeScript monorepo (Turborepo + pnpm). Stripe Connect and the phone apps are Phase 2. See `docs/research/Website-only Phase I - features and technical spec.md`.
