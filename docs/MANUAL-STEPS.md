# Manual steps and checks

*Written December 17, 2026, from the state of the repo and of https://barnandmarket.com that day. Work top to bottom: each part assumes the ones above it are done. Tick boxes as you go. This list supersedes the unticked steps of "Go live" in `README.md`.*

What the live site showed on December 17:

| Check | Result | Meaning |
| --- | --- | --- |
| `https://barnandmarket.com/api/health` | `503 {"ok":false,"database":false}` | The Worker can't run database commands. Most likely its variables and secrets are missing (part 2). |
| `https://barnandmarket.com/robots.txt` | `Sitemap: http://localhost:3000/sitemap.xml` | `SITE_URL` isn't set. The fix is staged (part 1). |
| `/sign-in` | Shows "Continue with Google" | `GOOGLE_SIGN_IN=1` reached the Worker. |
| Google sign-in | Returns to `http://localhost:3000/auth/callback` | Same `SITE_URL` problem (part 1). |
| `/search?near=Ithaca, NY` | "We couldn't find Ithaca, NY" | No towns loaded yet (part 6). |
| `/sitemap.xml` | 8 addresses, no farm pages | No farms loaded yet (part 6). |

---

## 1. Ship the staged fixes

- [ ] Look over the staged changes: `git diff --cached`. They are:
  - `apps/web/wrangler.jsonc`: `SITE_URL=https://barnandmarket.com` under `vars` (this is the localhost fix), plus `keep_vars: true`
  - `apps/web/test/schedule.test.ts`: a test that `SITE_URL` stays set to an https address
  - `README.md` and `CLAUDE.md`: step 7 wording and links to this file
  - `docs/MANUAL-STEPS.md`: this file
- [ ] Run `pnpm check`. It must pass.
- [ ] Commit and push to the branch Cloudflare deploys.
- [ ] In Cloudflare, open **Workers & Pages**, then **barn-and-market**, then **Deployments**, and wait for the new build to show as deployed.
- [ ] Open https://barnandmarket.com/robots.txt. The last line must be `Sitemap: https://barnandmarket.com/sitemap.xml`.

## 2. Give the Worker its variables and secrets (README "Go live" step 7)

The site only gets values from two places: `apps/web/wrangler.jsonc` and the Worker's settings. Build variables are used only while building, so the server can't read them while it runs.

Open Cloudflare, then **Workers & Pages**, then **barn-and-market**, then **Settings**, then **Variables and Secrets**. Make the list match this table exactly. Copy values from `apps/web/.env.local` unless the table says otherwise.

| Name | Type | Value |
| --- | --- | --- |
| `APP_SECRET` | Secret | A **new** long random value, not the one in `.env.local`. Make one with `node -e "console.log(crypto.randomBytes(32).toString('hex'))"`. |
| `CRON_SECRET` | Secret | A **new** long random value, made the same way |
| `SUPABASE_SECRET_KEY` | Secret | Supabase, then **Project Settings**, then **API Keys**, then **Secret keys** |
| `RESEND_API_KEY` | Secret | Resend, then **API Keys**. Use a key limited to sending from your verified domain (part 3). |
| `NEXT_PUBLIC_SUPABASE_URL` | Text | `https://<project>.supabase.co`, the same as in `.env.local` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Text | Same as in `.env.local` |
| `EMAIL_FROM` | Text | `Barn & Market <hello@mail.barnandmarket.com>`. The domain must be the one verified in Resend (part 3), not `example.com`. |
| `TEAM_EMAIL` | Text | The inbox that should get claim reviews, removal requests and contact messages |

Leave these out of the dashboard:

| Name | Why |
| --- | --- |
| `SITE_ENV`, `SITE_URL`, `GOOGLE_SIGN_IN` | They come from `apps/web/wrangler.jsonc` |
| `DATABASE_URL` | The Worker reaches the database through Hyperdrive |
| `NEXT_PUBLIC_TILES_URL` | Leave it unset until map tiles exist (part 9). Search shows a list until then. |

- [ ] All eight names above are present, and the four secrets show as **Secret**, not **Text**.
- [ ] Click **Deploy** (or push any commit) so the Worker restarts with them.
- [ ] Open https://barnandmarket.com/api/health. Expect `{"ok":false,"database":true,"lateJobs":[...]}` at first. `database: true` is what matters here. `lateJobs` empties once the scheduled jobs have run: `notices` within a few minutes, and `nightly` after the next 08:20 UTC.
- [ ] If it still says `"database":false`: open the Worker's **Observability**, then **Logs**, and filter on `/api/health`. The error says why.
  - `Missing setting APP_SECRET` (or another name): that value from the table above is missing or misspelled.
  - `password authentication failed` or `Invalid database credentials`: the Hyperdrive login is wrong. Set a new `app_server` password in the Supabase SQL editor (`alter role app_server with login password '...';`), then run `pnpm --filter @bam/web exec wrangler hyperdrive update 2a7104fffd7f49ada6cc219876bf29dc --origin-password=...`, then update `DATABASE_URL` in `apps/web/.env.local` to match.
  - `HYPERDRIVE binding is missing`: the id in `wrangler.jsonc` doesn't match **Workers & Pages**, then **Hyperdrive**.
  - A timeout: the Supabase project may be paused. Check its dashboard.
- [ ] Optional but recommended: give `app_server` a new password anyway. The current one appeared in a Claude Code session on December 17. Follow the "password authentication failed" fix above.

## 3. Sign-in emails (README "Go live" step 4, substeps 2 and 3)

Until this is done, only people on your Supabase team can get sign-in codes, and only 2 emails an hour.

- [ ] Resend: create an account and add the domain `mail.barnandmarket.com` under **Domains**. Add the DNS records it lists in Cloudflare (**barnandmarket.com**, then **DNS**, then **Records**), or let Resend add them. Wait until Resend shows the domain as **Verified**.
- [ ] Resend: open **Integrations**, then **Supabase**, then **Connect**. Choose this project and the domain, with the sender `Barn & Market <hello@mail.barnandmarket.com>`.
- [ ] Supabase: open **Authentication**, then **Emails**, then **SMTP Settings**. Check that **Enable custom SMTP** is on and that the sender is the one above.
- [ ] Supabase: open **Authentication**, then **Emails**, then **Templates**. Replace the body of **Magic Link** with the HTML below, then do the same for **Confirm signup**. Save each one.

  ```html
  <h2>Your Barn & Market sign-in code</h2>
  <p>Enter this code to sign in: <strong>{{ .Token }}</strong></p>
  <p>It expires in one hour. If you didn't ask for it, you can ignore this email.</p>
  ```

- [ ] Supabase: open **Authentication**, then **Sign In / Providers**, then **Email**. Set **Email OTP Length** to `6` and save.
- [ ] Supabase: open **Authentication**, then **Rate Limits**. Set **emails sent per hour** to at least `30`.
- [ ] Test on the live site: open https://barnandmarket.com/sign-in in a private window and enter an address that is **not** on your Supabase team, for example a second Gmail.
  - [ ] The email arrives within a minute, from `hello@mail.barnandmarket.com`, with a **6-digit code** and no link.
  - [ ] Entering the code signs you in, and a new account lands on "What do you do?" (`/welcome`).
  - [ ] Entering `000000` shows "That code isn't right, or it has expired."

## 4. Google sign-in (README "Go live" step 4, substep 4)

- [ ] Supabase: open **Authentication**, then **URL Configuration**.
  - [ ] **Site URL** is exactly `https://barnandmarket.com`, with no trailing slash.
  - [ ] **Redirect URLs** has both `https://barnandmarket.com/auth/callback` and `http://localhost:3000/auth/callback`.
- [ ] Google Cloud console: open **Google Auth Platform**, then **Audience**. While it says **Testing**, check that every Google account you will test with is under **Test users**.
- [ ] Live test, in a private window:
  - [ ] Open https://barnandmarket.com/sign-in?next=/sell and click **Continue with Google**.
  - [ ] The address bar goes to `accounts.google.com`, then to `https://barnandmarket.com/auth/callback?code=...`, never `localhost`.
  - [ ] A new account sees "What do you do?". Choosing farmer goes to `/sell`.
  - [ ] Sign out. Sign in again with an emailed code to the **same** Gmail address. You land in the same account: the name in `/settings` is unchanged, and so are any pages you created.
  - [ ] Click **Continue with Google**, then **Cancel** on Google's screen. You come back to `/sign-in` with an error message, and nothing breaks.
- [ ] If it fails, open the Worker's **Observability**, then **Logs**, and find the event:
  - `google_sign_in_failed`: Supabase refused to start. Check that Google is on under **Sign In / Providers**.
  - `sign_in_callback_failed` with `error=redirect_uri_mismatch` (shown by Google): the **Authorized redirect URI** in Google must equal Supabase's **Callback URL** exactly.
  - `sign_in_callback_failed` with a `code` such as `flow_state_not_found`: the sign-in cookie was lost. Start and finish on the same address (`https://barnandmarket.com`, not `www.`).
  - `sign_in_finish_failed`: the account signed in, but its profile couldn't be saved. A database problem, so see part 2.
- [ ] When ready for the public: in **Audience**, click **Publish app**. Then in **Branding**, click **Verify branding** so Google's screen says "Barn & Market" instead of your Supabase address.

## 5. Cloudflare settings (README "Go live" step 6)

- [ ] **Workers & Pages**, then **barn-and-market**, then **Settings**, then **Build**: **Enable Preview Builds** is **off**. With it on, other branches would deploy against live data (`TODOS.md` 3f).
- [ ] **Settings**, then **Domains & Routes**: `barnandmarket.com` is listed. Decide on `www.barnandmarket.com`. If you keep it, add a Redirect Rule (**barnandmarket.com**, then **Rules**, then **Redirect Rules**) sending `www` to `https://barnandmarket.com` with status 301. Otherwise Google sign-in from `www` will fail on the cookie.
- [ ] **Account**, then **Billing**: the plan is **Workers Paid**. The free plan's 10 ms limit breaks these pages.
- [ ] **Settings**, then **Trigger Events**: two cron triggers, `* * * * *` and `20 8 * * *`.

## 6. Load towns and farms (README "Go live" step 8)

Do this from your own computer. Both tools write to the database in `DATABASE_URL` in `apps/web/.env.local`, which is the live one.

- [ ] Towns: from census.gov, open **Geography**, then **Reference Files**, then **Gazetteer Files**, and download the current national files for **Places**, **County Subdivisions** and **ZIP Code Tabulation Areas**. Unzip all three `.txt` files into one folder, then run:
  `pnpm seed:towns C:\path\to\gazetteer-folder`
- [ ] Check: https://barnandmarket.com/search?near=Ithaca%2C+NY now finds the town, and so does a ZIP such as `14850`.
- [ ] Before loading farms: get USDA's written OK to republish the directory (part 10). Don't run `--write` before then.
- [ ] Farms, dry run first. Download each directory from usdalocalfoodportal.com (CSA, on-farm market, farmers market and so on). The `.xlsx` file it gives you works as it is; a CSV works too. Run each one **without** `--write`, naming its directory (`csa`, `farmersmarket`, `onfarmmarket`, `foodhub` or `agritourism`):
  `pnpm seed:usda C:\path\to\csa_2026-....xlsx csa`
  - [ ] The counts it reports look right (not zero, and not every row skipped).
  - [ ] Any column names it complains about are fixed in `tooling/usda-seed` before going further. The expected columns came from USDA's documentation, not from a real file.
- [ ] Run the same commands again with `--write`.
- [ ] Read 50 imported farm pages (`/s/<slug>`, chosen from different states):
  - [ ] No street address appears where the rules in `docs/PHASE-1-PLAN.md` section 5 say it shouldn't.
  - [ ] No personal phone number or personal email shows where it shouldn't.
  - [ ] No large or industrial operations slipped in (the scope is farms under 500 acres).
- [ ] https://barnandmarket.com/sitemap.xml now lists farm pages.

## 7. Admin and monitoring (README "Go live" steps 9 and 10)

- [ ] Sign in on the live site once with the email you'll use as admin. Then run this in the Supabase SQL editor, with your email:
  `insert into admins (profile_id) select id from auth.users where email = 'you@example.com';`
- [ ] Open https://barnandmarket.com/admin. It loads instead of sending you to sign in.
- [ ] Add an uptime monitor (UptimeRobot's free plan, or Cloudflare's Health Checks) for `https://barnandmarket.com/api/health`. Alert on any non-200 response. Use 5-minute checks, and alert your phone and email.

## 8. Prove it works for real (TODOS.md 3b)

- [ ] Tests on a real database: in Supabase, create a branch, or a separate free project, called `test`. Run all migrations on it, then in PowerShell:
  `$env:TEST_DATABASE_URL="postgresql://postgres:...@db.<test-project>.supabase.co:5432/postgres"; pnpm test`
  Never use the live database for this. All tests must pass, including the ones that check two people acting at once.
- [ ] Claim flow: on the live site, claim a farm whose listing has an email address you control. The claim code email arrives, the code works, and the page shows as yours.
- [ ] Claim review flow: claim a farm whose listing has no email. `TEAM_EMAIL` receives the review request, and approving it in `/admin` works.
- [ ] Removal request: request removal of a test page. It reaches `/admin`, and approving it hides the page.
- [ ] Contact form: send a message from `/contact`. It reaches `TEAM_EMAIL`.
- [ ] iPhone, Safari, on mobile data with Wi-Fi off: home page, search, a farm page, sign in with a code, and sign in with Google. Nothing is cut off or needs sideways scrolling.
- [ ] Android, Chrome: the same.
- [ ] Delete account: make a throwaway account, delete it in `/settings`, then check that the user is gone in Supabase under **Authentication**, then **Users** (within a day at most).
- [ ] Local check of today's change: restart `pnpm dev:local` and click **Continue with Google**. The "Pretend Google sign-in" page appears, and **Continue** signs you in.

## 9. Before you promote the site (TODOS.md 3c, 3d)

- [ ] Map tiles: upload a US Protomaps `.pmtiles` file to a Cloudflare R2 bucket, make it public on a custom domain such as `tiles.barnandmarket.com`, and add CORS for `https://barnandmarket.com`. Set `NEXT_PUBLIC_TILES_URL` to its address in **both** the Worker's build variables and its runtime variables, then redeploy. Check that `/search` shows a map.
- [ ] Turnstile (bot check): create a widget in Cloudflare under **Turnstile** for `barnandmarket.com`. The code isn't written yet: ask for it in a Claude Code session.
- [ ] Decide where photos are stored: R2 or Supabase Storage.

## 10. Legal, data rights and decisions (TODOS.md 1, 2, 3, 3a; PHASE-1-PLAN.md "Legal work before launch")

These need you or a lawyer. Code can't do them.

- [ ] Email directoryupdates@ams.usda.gov and ask for **written** confirmation that the USDA Local Food Directories can be republished on a commercial site, contact details included. Keep the reply in `docs/`.
- [ ] Have a lawyer review `/privacy` and `/terms`, plus a seeded-listing and removal policy. Then remove the "draft" notices and let search engines index those pages.
- [ ] Trademark search on the final name before buying more domains or printing anything.
- [ ] Read the live wording on `/`, `/how-it-works`, `/pricing`, `/your-data` and `/help`. It must not promise anything Phase 1 doesn't do (no online payment, no app).
- [ ] Decide the final product name (needed for the Twilio sender and the domain).
- [ ] Decide whether the GetRawMilk.com data has any use (`docs/PHASE-1-PLAN.md` section 15).
- [ ] Before Release 2: shopper and producer agreements (home addresses, paying at pickup, food safety, no-shows), and confirmation of sales tax duties while you don't handle payments.

## 11. After every deploy

- [ ] https://barnandmarket.com/api/health returns 200 with `"ok":true`.
- [ ] Sign in with Google and with a code, and check that you stay signed in after 5 minutes (`TODOS.md` 3g: the Cloudflare adapter's session refresh).
- [ ] Glance at the Worker's **Observability**, then **Logs**, for new errors in the first 10 minutes.
