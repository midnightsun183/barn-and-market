# Barn & Market: Phase 1 engineering plan

*Written December 14, 2026 after an engineering review with Corey. Updated December 16, 2026: sections 16 and 17 record what was built and the move to Cloudflare, and the sections they affect now describe the code as it is. `PHASE-1-PLAN.md` says what ships and when. This document says how it is built. Both win over the older research docs.*

## 1. Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Review depth | Full review |
| 2 | Who may write to the database? | Server commands only, through a limited database role. Browsers can only read. |
| 3 | How is stock counted? | Per product and pickup date, with "repeat weekly". Outside inventory apps come in Phase 2-3. |
| 4 | When is `/api/v1` built? | Release 3, only the endpoints the offline queue needs |
| 5 | Code layout | The website plus two packages |
| 6 | Where do tests run? | Supabase test databases and the local PGlite database. No Docker. (Was Vercel previews; see section 17.) |
| 7 | Live stock updates? | None. Pages update when the person reloads. Stock is always checked at checkout. |
| 8 | Market organizer tools | Release 3, scheduled last |

Settled without a question, because one answer was clearly better:

- **Kysely, not Drizzle.** Migrations, access rules and map queries are SQL. Kysely's types are generated from the database, so tables are defined once.
- **oRPC or ts-rest** is decided in Release 3, when the API is built.

---

## 2. Code layout

```
apps/
  web/                    pages, forms, emails, styles, cron routes
    worker.ts             Cloudflare entry: the site plus scheduled jobs
    wrangler.jsonc        Cloudflare settings: Hyperdrive, schedules
  mobile/                 reserved, empty until Phase 2
packages/
  domain/                 rules and commands; never imports from apps/
    commands/             the only code that writes data
    queries/              shared reads
    rules/                order states, cutoffs, open now, address visibility
    notices/              what to send, to whom, by which channel
    usda/                 USDA file parsing
    parser/               "say it, type it, text it" (Release 3, not yet)
  db/
    supabase/migrations/  hand-written SQL, including access rules
    src/types.ts          generated from the database; never edited by hand
tooling/
  local/                  the whole site on one computer, no accounts
  usda-seed/              USDA and Census loading
```

A lint rule blocks `packages/` from importing `apps/`, and blocks pages from importing the write connection.

**One function each, used everywhere:** allowed order moves, address visibility, pickup cutoff, open now, unit formatting. A second copy of the address rule is how a home address leaks.

---

## 3. Reads and writes

```
READ    page --> server, as app_reader with the person's ID --> RLS --> only rows they may see

WRITE   form / text message / offline queue / scheduled job
            |
            v
        command:  1 check input (Zod)
                  2 check who is asking
                  3 check the rule
                  4 one transaction as app_writer:
                       change + history + notice
            |
            v
        typed result or named error
```

- Supabase's `anon` and `authenticated` roles have no table rights at all; every read goes through the server. New tables start with no access.
- `app_writer` gets only the tables and actions it needs. It cannot change the schema or skip access rules.
- The service-role key is limited to the auth and storage admin tasks that require it.
- A command can't be defined without an `allow` rule. Public commands must say so explicitly.
- The website logs in once, as `app_server`, and switches to `app_reader` or `app_writer` inside each transaction. On Cloudflare it connects through Hyperdrive. The role and the person's ID are set with `set local`, so nothing carries over to the next request. The password is set separately in each environment.

**Why the original design was replaced:** it ran commands with the signed-in person's permissions. Reserving must lock and change the farm's stock, which a shopper shouldn't be able to edit. Supabase also lets browsers reach the database directly, so any write a person is allowed could skip our commands.

### Addresses

Public tables hold only what may be shown: town, general area, or the exact address if the seller chose that. Exact hidden addresses live in `private_places`, which the public role can't read. One query returns an exact address, and only when the seller's setting allows it or that person has an accepted reservation.

---

## 4. Data

```
profiles --< memberships >-- seller_accounts --< places
             owner | staff        |    |            |
                                  |    |            +-- private_places
                                  |    +--< products
                                  |
                                  +--< pickup_schedules --< pickup_dates
                                          (weekly rule)       |
products --< stock_rules (5 every week)                       |
products --< stock_days >-------------------------------------+
                |  available, source: manual | weekly | external
                +--< stock_events (history of every change)

orders --< order_items >-- stock_days        one order = one farm, one pickup date
orders --< order_events (who, what, when)

csa_programs --< csa_shares --< csa_memberships --< csa_weeks
market seller_account --< market_vendors >-- vendor seller_account    (Release 3)
                      --< market_days --< market_attendance

notices    one row per message to send, with a unique key
seeded_farms, removed_farms    USDA records and the never-import-again list
audit_log    every admin action
```

### Stock rules

- `stock_days.available` is the number shoppers see. It and the matching `stock_events` row always change in the same transaction. A nightly check compares the two and alerts on any difference.
- Weekly rules create dates 8 weeks ahead. Running the job twice creates nothing new.
- Editing a weekly rule changes only future dates the farmer hasn't edited by hand.
- If a farmer lowers a date below what is already reserved, the date is marked oversold and the farmer sees which orders are affected.
- Stands without preorders use the same table with today's date.
- A product used in CSA boxes is reduced with the reason `csa_box`, so boxes and regular sales share one count.
- `source` is how outside inventory apps connect later. Phase 1 writes only `manual` and `weekly`.

### Farms and CSAs of every size (Release 2)

Staff invitations, several pickup places, bulk stock edits, copy last week, pause a week, and member and packing lists that can be filtered and printed. A one-person garden sees none of this until it adds a second place or person.

---

## 5. Reserving

```
REVIEW CART            CONFIRM                     AFTER SAVING
load current stock --> check again, for real  -->  notices sent by the job
6 wanted, 6+ left      lock stock rows in ID order
  -> continue          check cutoff, quantity, price
6 wanted, 2 left       reduce stock, add history
  -> "Only 2 left"     save order and notice
     [Reserve 2]       commit
     [Remove]             |
6 wanted, 0 left          +-- changed since review?
  -> "This item is no         save nothing for that farm,
     longer available"        show the same messages
```

- Nothing is reserved at a different quantity or price without the shopper's approval.
- Locking rows in ID order prevents two carts from blocking each other.
- The form carries a request ID, so a double tap returns the first result.
- Each farm in the cart is its own transaction. Other farms' items stay reserved if one fails.

Put this diagram in a comment above the reserve command. Also add diagrams above the order states, CSA states, weekly stock job, notice sender and offline queue.

---

## 6. Background work

| Job | Runs | If it fails or runs twice |
|---|---|---|
| Send notices | Every minute | Takes unsent rows with a lock; retries 3 times; unique key prevents repeats |
| Expire old requests | Every 15 minutes | Cleanup only. Expiry is also checked whenever an order is read or changed. |
| Pickup reminders | Hourly | Creates notices with a unique key |
| Create weekly stock | Nightly | Safe to repeat |
| Compare stock and history | Nightly | Alerts only; never corrects on its own |
| USDA refresh | Monthly | Stops on unexpected format; touches only unclaimed farms |

A notice whose email provider confirms slowly could still be sent twice after a crash. That is acceptable for a reminder, so messages never contain one-time instructions that break when repeated.

Jobs are Worker cron triggers, listed in `apps/web/lib/schedule.ts` (section 17).

---

## 7. Offline (Release 3)

```
tap --> save on phone --> show "waiting to send" --> signal returns
            |                                             |
            |                              /api/v1 --> same command
            |                                 |
            |                +----------------+----------------+
            |             accepted         already received   rejected
            |             remove           remove             keep, show reason
            v
   storage unavailable --> warn: "Offline saving is off"
```

- Works for stock changes, sales log entries and Restock posts.
- Every change names its pickup date, so a late sale never reduces next week's stock.
- iPhones can't send in the background, so the queue also sends when the site is opened or returned to.
- Signing out warns about unsent changes, then clears farm data from the device.
- If the session expired, the queue waits for sign-in and keeps everything.

---

## 8. Market organizer tools (Release 3, last)

```
invited or requested --> approved --> attending a market day
                    +--> declined
approved --> removed (the vendor's own page and stock are untouched)
```

- Organizers approve vendors, mark who is attending each day, post notices, and get one page combining what attending vendors have.
- **A vendor must agree to be listed.** An organizer can't add a claimed farm without its approval.
- Organizers can see a vendor's public page and attendance only. They can't see its orders, customers, private address or sales, and can't edit its stock.
- If these tools run late, the rest of Release 3 ships without them.

---

## 9. Environments and tests

```
branch --> temporary Supabase database (sample data only)
       --> preview site connected to it (not yet on Cloudflare; TODOS 3f)
       --> checks and tests --> fail: merge blocked
                            --> pass: merge, then the database is deleted
```

| Environment | Database |
|---|---|
| Local coding | `pnpm dev:local` (PGlite, no accounts), or the shared Supabase development project |
| Each branch | Temporary Supabase branch |
| Production | Production project, recovery to any point turned on before Release 2 |

- Needs Supabase Pro and Cloudflare Workers Paid. A small branch database is about 1.3 cents an hour and isn't covered by Supabase's spend cap, so close unused branches and set a billing alert.
- Never copy production data into a test database.
- Email and texts go to a fake sender everywhere except production.
- Tests create their own farms and people, so runs don't interfere.
- Without Docker, migrations are written by hand and checked on a branch. Some Supabase tools that compare databases won't run locally.

### What must be tested

`U` logic, `D` real database, `B` browser. Items marked + were missing from the earlier plan.

```
RELEASE 1: FIND FARMS
  Sign in -> code ok | wrong | expired | Google cancelled                  U B
  USDA import -> new | changed | duplicate+ | bad row | file broken        U D
     '-> claimed stays untouched | removed stays removed                   D
  Search -> results | typo | none | bad ZIP | location denied              U D B
  Farm page -> unclaimed (town only) | claimed (farm's choice)             D B
  Claim -> code ok | wrong x5 | manual review+ | two people at once+       U D

RELEASE 2: RESERVE AND JOIN
  Weekly stock -> create+ | change one week+ | pause+ | clock change       U D
  Checkout -> all left | some left | none left | price changed             U D B
     '-> sold during final tap | double tap | past cutoff                  D B
     '-> several farms, some fail+                                         D B
  Order status -> each allowed move | each blocked move                    U D
  Cancel -> part | all | after cutoff | right date restocked               U D B
  Address -> before accept | after accept | after cancel+                  D B
  CSA -> join | last share | waitlist | skip | pause+ | season ends        U D
  Notices -> sent | retry | duplicate+ | gives up and shows farm+          U D
  Messages -> send | blocked sender+ | reported+                           D
  Staff -> can manage orders | can't remove the owner | removed at once    D
  Export -> own data only | risky spreadsheet formulas removed+            U D

RELEASE 3: GROW THE NETWORK
  Offline queue -> sent | twice | rejected | signed out | wrong clock      U D B
  Text update -> clear | unclear | UNDO | unknown number | fake sender     U D
  Restock -> partial claim | two want the last of it+ | alert sent         D
  Markets -> vendor agrees | declines | organizer can't see orders         D B
  Import, reviews, sales log, stand sign, weekly email                     U D

EVERY RELEASE
  Every command x every role -> allowed or refused                         D
  Every table x every role -> reads only what it should, writes nothing    D
```

The last two tests list commands and tables automatically, so a new one fails until someone states who may use it.

---

## 10. Failure modes

| Codepath | Realistic failure | Test | Handled | Person sees |
|---|---|---|---|---|
| Sign in | Email provider slow | Yes | Yes | "Send again" |
| USDA import | Column renamed | Yes | Stops, alerts | Nothing changes |
| Search | Database timeout | Yes | Yes | "Try again" |
| Claim | Two people claim at once | Yes | First wins, second reviewed | Clear message |
| Weekly stock | Job misses a night | Yes | 8-week buffer, alert | Nothing |
| Checkout | Last item sold mid-tap | Yes | Nothing saved for that farm | "No longer available" |
| Order status | Two staff act at once | Yes | Second is refused | Current state |
| Notices | Email provider down for hours | Yes | Retry, then farm dashboard | Warning on the order |
| Address | Cached page includes private data | Yes | Not in public tables | Never shown |
| Staff removal | Old session still open | Yes | Access checked every time | "No access" |
| Offline queue | Sent twice after weak signal | Yes | Same request ID | One change |
| Text update | Matches wrong product | Yes | Confirm and UNDO | Text reply |
| Market page | Vendor drops out that morning | Yes | Read on page load | Updated list |

**Critical gaps left: 0**, provided every row is built with its test.

---

## 11. Performance

| Where | Approach |
|---|---|
| Map and search | One location-indexed query serves both; groups pins; limits results |
| Farm dashboard | Orders and items in one query |
| Stock | Indexes on pickup date and product, and product and pickup date |
| Public farm pages | Cached and refreshed when the farm makes a change; show "as of 9:42". Not cached yet (section 16). |
| Checkout, dashboard, private pages | Never cached |
| Messages | Update on reload; new messages also trigger an email or text |
| Photos | Resized before upload |

No live database connections are kept open for visitors. Hyperdrive pools the connections to Supabase. The first limits at high traffic are map search and database connections.

---

## 12. Build order

**Before going live:** Supabase Pro, Cloudflare Workers Paid, development project, USDA data permission.

**Release 1** (built December 14 to 16, 2026, except the preview environments in step 1: `TODOS.md` 3f)
1. Website, two packages, lint rules, preview environments, automated checks
2. Database roles, access rules, command wrapper, and the two "every role" tests
3. Sign-in, profiles, seller accounts
4. USDA import on sample data
5. Home page, search, map, farm pages
6. Claiming, removal, admin review

**Release 2**
1. Pickup schedules, weekly stock, stock history
2. Orders, checkout checks, cancellation
3. Notices and reminders
4. Address sharing after acceptance
5. Staff, CSA tools, dashboards, messages, export

**Release 3**
1. Parser and text updates
2. `/api/v1` and the offline queue
3. Restock, sales log, stand signs
4. Reviews, import, weekly email
5. Market organizer tools

Build step 2 of Release 1 before any feature. Everything else depends on it.

## 13. What already exists

Release 1, described in sections 16 and 17. Reused from the research docs: design mockups, table groupings, command list and parser design. Not reused: the permission model, the single stock count, the 10-package layout, live updates and the week-1 API.

**Outdated diagrams:** the request flow in the website spec (section 2.4) and the system overview in the technical architecture doc (section 1). Both show the old design, and both put the website on Vercel.

## 14. Not in scope

| Item | Why |
|---|---|
| Outside inventory apps | Phase 2-3; the `source` field leaves room |
| Phone app, online payments, other countries | Phase 2 or later |
| Full public API and its documentation | No user until the apps |
| Live updates | Corey chose reload plus a checkout check |
| Market fees, stall maps, vendor applications with payment | Beyond the organizer tools approved for Release 3 |
| Local database through Docker | Corey chose Supabase, with PGlite locally |

## 15. Review summary

| Section | Result |
|---|---|
| Scope | Full review; product scope unchanged, plus organizer tools |
| Architecture | 3 decisions: write access, stock model, API timing |
| Code quality | 1 decision: code layout; Kysely settled |
| Tests | 1 decision: where they run; 15 missing paths added |
| Performance | 1 decision: no live updates |
| Critical gaps | 0 left if built as written |
| Unresolved decisions | None from this review; product questions remain in `PHASE-1-PLAN.md` section 15 |

## 16. Release 1 as built (December 14, 2026)

What differs from the plan above:

| Plan | Built | Why |
|---|---|---|
| Connect as `app_writer` | One login, `app_server`, switches to `app_reader` or `app_writer` inside each transaction | One connection pool and one password |
| Browsers can read through RLS | Browsers have no table rights at all | Every read goes through the server, so nothing is lost |
| RLS uses `auth.uid()` | RLS uses `app.user_id()`, set for each transaction | Reads no longer go through Supabase's browser API |
| `packages/db/migrations` | `packages/db/supabase/migrations` | The folder Supabase's tools expect |
| Tests on Supabase only | The same tests also run on PGlite, which is real Postgres and PostGIS inside Node | Works before accounts exist, and still needs no Docker |
| shadcn/ui, React Hook Form | Plain forms with server actions | Release 1 has few forms, and these work without them |
| Cached farm pages | Not cached | The header shows who is signed in. Revisit when traffic needs it |

Choices made while building:

- Claim codes: 6 digits, 30 minutes, 5 tries in total even if a new code is sent, then a person decides. Each person can start 5 claims a day, and each farm can be sent 6 codes a day.
- An unclaimed farm's hidden address isn't stored, even privately. Only farmers markets keep theirs.
- Contact details and street addresses are removed from USDA descriptions of farms. This is pattern matching, so spot-check the first real import.
- A township name used more than once in a state is left out, because its pin could land in the wrong county. Farms there are reported as "unknown town" and not imported.
- Typed addresses aren't turned into map points. A farm that shows its address gets a pin in the middle of its town unless USDA gave an exact point. Geocoding needs a provider.

Checked: 130 automated tests; every page; the sign-in, claim, edit, review, removal and delete-account journeys by hand in a browser; the site with its database off; search with 30,000 farms (nearby 16 ms; typed words up to 0.6 s on the local database).

Not checked: a real Supabase project, real email, Google sign-in, a real USDA file, two people truly acting at once, iPhones, and screen readers. Browser journeys aren't automated yet.

## 17. Hosting moved to Cloudflare (December 16, 2026)

Corey chose Cloudflare Workers over Vercel. The site is the same Next.js app, run through the OpenNext adapter.

```
visitor --> Cloudflare (DNS + Worker "barn-and-market")
               |
               +-- fetch ------> Next.js (OpenNext) --+--> Hyperdrive --> Supabase Postgres
               |                                      +--> Supabase Auth, Resend
               +-- scheduled --> lib/schedule.ts --> /api/cron/notices  (every minute)
                                                 --> /api/cron/nightly  (08:20 UTC)
```

| Before (Vercel) | Now (Cloudflare) | Why |
|---|---|---|
| One shared database pool per server | A pool per request, each connection closed after one use, through Hyperdrive | A Worker can't reuse a connection opened by another request. Hyperdrive keeps the real connections to Supabase open. |
| `vercel.json` crons | Worker cron triggers in `wrangler.jsonc`, run by `worker.ts` | A job is still a signed request to `/api/cron/*`, so it runs the same code and checks. A test keeps the two schedule lists equal. |
| `VERCEL_ENV` | `SITE_ENV` (development, preview, production) | Decides search-engine access, and whether email may be printed instead of sent |
| `x-vercel-forwarded-for` | `cf-connecting-ip` | The visitor's address for rate limits. Cloudflare sets it, so visitors can't fake it. |
| A preview site per branch | None yet | Cloudflare's branch previews would use the live database. See TODOS 3f. |

Also changed:
- Next.js 16.5.1 to 16.5.2, the lowest version the adapter accepts.
- The database pool now has an error listener. Without one, a connection dropped while idle stopped a Node server. On Workers, the "socket has been closed" message from a connection closed on purpose is expected and not logged.
- Next's AGENTS.md upgrade notes are switched off (`experimental.agentUpgrade: false`).

Checked: 138 automated tests. A Cloudflare build and a dry-run deploy (2.1 MB compressed). The site run locally in Cloudflare's own runtime (`pnpm dev:local --worker`): every page; sign-in; claiming by emailed code; editing, including an error; admin; the map; both scheduled jobs; an unknown schedule failing loudly; and 220 requests, 40 at a time, with no errors.

Not checked: a real deploy, real Hyperdrive to Supabase, and Workers' limits under real traffic. OpenNext's support for `proxy.ts` is marked experimental (TODOS 3g).

## Sources

- [Supabase: branching](https://supabase.com/docs/guides/deployment/branching) and [branching costs](https://supabase.com/docs/guides/platform/manage-your-usage/branching)
- [Supabase: connecting to Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [OpenNext for Cloudflare](https://opennext.js.org/cloudflare): [databases](https://opennext.js.org/cloudflare/howtos/db), [custom worker](https://opennext.js.org/cloudflare/howtos/custom-worker), [environment variables](https://opennext.js.org/cloudflare/howtos/env-vars)
- [Cloudflare: Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/), [branch builds](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), [limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare: Hyperdrive with Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/)
