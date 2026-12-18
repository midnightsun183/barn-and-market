# To do

Follow-up work from the December 14, 2026 plan review, updated December 16 after Release 1 was built and hosting moved to Cloudflare. Details are in `docs/PHASE-1-PLAN.md`.

Priority: P1 = blocks a Phase 1 release, P2 = needed for Phase 2, P3 = later. Effort: S, M, L, XL.

## P1: Phase 1

### 1. Legal and user agreements for shoppers and producers
- **What:** Terms of use, privacy policy, and separate shopper and producer agreements.
- **Why:** The original plan has no legal documents, and many farms, CSAs and gardens are also the producer's home.
- **Must cover:** home address sharing and misuse; seeded listings and removal; direct payment by cash, PayPal or other processors; refunds and no-shows; food safety responsibility; CSA shared risk, cancellation and farm closure.
- **Pros:** Protects producers, shoppers and Barn & Market.
- **Cons:** Lawyer cost, and it can delay a release.
- **Start here:** The "Legal work before launch" table in the plan.
- **Effort:** M. **Blocks:** Release 1 (general terms and seeding), Release 2 (shopper, producer and CSA terms).

### 2. Confirm USDA directory reuse terms
- **What:** Get written confirmation that the data can be republished commercially, including contact details.
- **Why:** The whole directory depends on it, and the terms were not found during the review.
- **Pros:** Removes the biggest Release 1 risk. **Cons:** May limit which fields we show.
- **Start here:** directoryupdates@ams.usda.gov, listed on USDA's directory pages.
- **Effort:** S. **Blocks:** Release 1.

### 3. ~~Rewrite home page lines that promise Phase 2 features~~
Done December 14, 2026. Corey should still read the new wording on `/`, `/how-it-works`, `/pricing`, `/your-data` and `/help`.

### 3a. Replace the draft privacy policy and terms
- **What:** `/privacy` and `/terms` are drafts marked as not reviewed, and are hidden from search engines.
- **Effort:** S once item 1 is done. **Blocks:** Release 1.

### 3b. Prove Release 1 on real services
- **What:** Run the tests on a Supabase branch. Try a real USDA file without `--write`, then read 50 imported pages for leaked addresses or phone numbers. Send a real claim email. Test on an iPhone.
- **Why:** The file's column names are from documentation, not a real file, and the local database can't test two people at once.
- **Effort:** S. **Blocks:** Release 1. **Depends on:** Supabase and Cloudflare accounts, item 2.

### 3c. Map tiles
- **What:** Put a US Protomaps file on storage we control and set `NEXT_PUBLIC_TILES_URL`. Host the map's fonts and icons ourselves too; they now come from protomaps.github.io.
- **Why:** Without it the site shows lists only.
- **Effort:** S. **Blocks:** the map, not the release.

### 3d. Bot check and photos
- **What:** Add Cloudflare Turnstile to sign-in, contact and removal forms, which now have hourly or daily limits and a hidden trap field. Choose where photos are stored, then add uploads.
- **Effort:** M. **Blocks:** Turnstile before wide promotion.

### 3e. Automated browser tests
- **What:** Turn the journeys checked by hand into Playwright tests that run with `pnpm dev:local`.
- **Effort:** S. **Blocks:** Release 2.

### 3f. A test site on Cloudflare
- **What:** Make a second Supabase project for testing, its own Hyperdrive config, and either Cloudflare's Worker Previews pointed at it or a second Worker. Then turn on preview builds for branches.
- **Why:** On Vercel every branch got a preview site on a temporary database. Cloudflare's branch previews would use the live database unless set up separately, so they are off for now (`preview_urls: false`, and "Enable Preview Builds" left off).
- **Pros:** Changes can be tried on a real setup before they go live. **Cons:** A second database to pay for and keep migrated.
- **Effort:** S. **Blocks:** Release 2, when reservations make mistakes costly. **Depends on:** 3b.

### 3g. Keep an eye on the Cloudflare adapter
- **What:** OpenNext runs `proxy.ts` on Workers as "experimental". Cloudflare now points new projects to vinext, its rebuild of Next.js on Vite. Re-check both at each Next.js upgrade; the adapter needs Next 16.5.2 or later.
- **Why:** `proxy.ts` refreshes sign-in sessions. If an adapter update breaks it, people get signed out.
- **Effort:** S each upgrade. **Watch for:** the adapter's release notes, and the site's sign-in in the first five minutes after a deploy.

### 3h. Go live on Cloudflare
- **What:** Follow "Go live" in `README.md`: Workers Paid, the Hyperdrive connection (its id goes in `apps/web/wrangler.jsonc`), the Worker's build settings and values, then the domain.
- **Why:** The code is set up for Cloudflare, but no account is connected. Deploys fail until the Hyperdrive id is filled in, and the Worker's name must match `wrangler.jsonc`.
- **Watch for:** Supabase's Direct connection may need IPv6. If creating the Hyperdrive connection fails, try Supabase's session pooler.
- **Effort:** S. **Blocks:** Release 1. **Depends on:** a Supabase project; the final name and domain before launch.

### 3i. After the reservations MVP
- **Pickup reminders and expiring unanswered requests.** A scheduled job in `apps/web/lib/schedule.ts`. Remind shoppers the day before, and close `requested` reservations that nobody answered once their day has passed (they now just read "Not confirmed"). **Effort:** M. **Do first.**
- **Prove the reservation race on a real Supabase branch.** Two shoppers reserving the last item, and a double tap, with `TEST_DATABASE_URL` set. The local database has one connection, so it can't prove these. **Effort:** S. **Depends on:** 3b.
- **Per-farm time zones.** "Today" is US Eastern for everyone (`todayEastern`), so a California pickup closes at 9 PM on the evening before. `places.time_zone` already exists. **Effort:** S.
- **A cutoff before pickup.** Reservations stay open until the pickup day ends, so someone can reserve after the stand closed. **Effort:** S.
- **Repeat weekly, copy last quantities, "taking reservations" in search.** Stretch S1 to S3 in `docs/plans/MVP.md`. **Effort:** S each.
- **Browser tests for the reservation path.** The T16 walkthrough, as Playwright tests (see 3e). **Effort:** S.

## P2: Phase 2

### 4. Online payments
- **What:** Add card payments, payouts, refunds and our fee.
- **Why:** This is the planned income. Phase 1 earns nothing from sales.
- **Starting design from the review:** one charge per farm; pay farms 24 hours after pickup, or 24 hours after the window closes if nobody reports a problem; pay stand sales right away; 3% plus actual card cost; return our 3% on refunds; farm-set card minimum, suggested $5.
- **Watch for:** refunds, chargebacks and card fees hit our balance first; sales tax collection; tax forms; sell-by-weight amounts above the card hold.
- **Pros:** Revenue and fewer no-shows. **Cons:** Financial liability and tax duties.
- **Effort:** XL. **Depends on:** 1, and Phase 1 results.

### 5. One customer payment, split between farms
- **What:** Shoppers pay Barn & Market once, and each farm's share is sent behind the scenes.
- **Why:** Simpler for shoppers, and one card fee instead of one per farm.
- **Must support:** cancelling part of an order, as Amazon does.
- **Watch for:** Stripe can't capture a normal payment twice, so sell-by-weight items need their own charge.
- **Pros:** Cleaner checkout. **Cons:** May be more complex than it is worth; Corey flagged this.
- **Effort:** L. **Depends on:** 4.

### 6. CSA payments, PayPal and other processors
- **What:** Decide how CSA shares are paid for when farms use PayPal, another processor or cash.
- **Why:** Farms need money before the season, but a farm closing midway leaves members unpaid for. 100 members at $600 is $60,000.
- **Starting point:** charge through the farm's own account so losses reach it before us. Corey has not approved this.
- **Pros:** Farms keep their early cash. **Cons:** Several payment routes to support.
- **Effort:** L. **Depends on:** 1, 4.

### 7. iOS and Android apps
- **What:** Build the apps on `/api/v1`, extending the small version made in Release 3.
- **Why:** Better use in the field, push notifications and app store presence.
- **Watch for:** Apple rejects apps that only repackage a website, and expects another private sign-in option beside Google. New personal Google Play accounts need 12 testers for 14 days.
- **Pros:** Stronger field use. **Cons:** Two store reviews and more testing.
- **Effort:** XL. **Depends on:** Phase 1 results.

### 8. Revisit how the app works offline
- **What:** Choose between reusing the website's offline queue, adding PowerSync, or launching online-only.
- **Why:** Farms often have poor signal, but PowerSync adds a service and a second set of access rules.
- **Starting recommendation:** reuse the website queue, then use Release 3 results to see whether it is enough.
- **Pros:** Avoids two offline systems. **Cons:** Covers fewer screens than PowerSync.
- **Effort:** M to decide. **Depends on:** Release 3. **Blocks:** 7.

### 10. Connect outside inventory apps
- **What:** Let farms bring in stock counts kept in another system, such as Square or Shopify.
- **Why:** Some producers already track stock elsewhere and won't update it twice. Corey asked for this in Phase 2 and 3.
- **Current state:** Phase 1 supports counts entered by hand and counts that repeat weekly. Each stock date has a `source` field reserved for this.
- **Decide first:** which system wins when both change, how often to sync, and what shoppers see when a connection fails.
- **Start here:** Ask pilot farms which systems they use, then build one connection.
- **Pros:** Easier for larger farms to join. **Cons:** Every connection needs ongoing upkeep.
- **Effort:** L per system. **Depends on:** Release 2 stock.

## P3: Later

### 9. Expand beyond the US
- **What:** Add countries one at a time.
- **Why:** Worldwide is the long-term goal.
- **Watch for:** USDA data is US-only; OpenStreetMap has share-alike terms; EU and UK privacy law generally requires telling people when their data comes from public sources; each country has its own tax and food rules; Stripe transfers reach only some countries.
- **Pros:** Much larger market. **Cons:** Repeated legal and data work for each country.
- **Effort:** XL. **Depends on:** a US area that sustains itself.
