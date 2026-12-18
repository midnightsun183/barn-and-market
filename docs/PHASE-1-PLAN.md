# Barn & Market: Phase 1 plan

*Written December 14, 2026 after a full plan review with Corey. Updated December 16, 2026: Release 1 is built but not live, and the website now runs on Cloudflare instead of Vercel. Where this document and the older research docs disagree, this one wins. Items marked **[REVIEW]** are proposals that Corey has not confirmed yet. How it is built: [PHASE-1-ENGINEERING.md](PHASE-1-ENGINEERING.md).*

## 1. Summary

Phase 1 is a **US-only website** that sellers can install on a phone's home screen. Shoppers find local farms, reserve food and sign up for CSAs, then **pay the farm directly**. Barn & Market takes no payments and earns no sales fee in Phase 1.

It is built by Corey with Claude Code and ships in three releases, estimated for mid-February, mid-April and mid-June 2027.

iOS and Android apps, online payments and other countries are Phase 2.

### Decisions made in the review

| # | Question | Decision |
|---|---|---|
| 1 | Website, apps or both? | First chosen as web then apps in Phase 1. **Replaced by #11: apps move to Phase 2.** |
| 2 | Review mode | Hold scope: keep the features, fix the gaps. |
| 3 | Where do we launch? | The goal is worldwide. Tompkins County, NY is placeholder text. Listings are seeded from public data. |
| 4 | What works on day one? | US first for both directory and selling, then worldwide. |
| 5 | Multi-farm cart payment | One payment per farm, with a task to move to one customer payment split behind the scenes. Shoppers can cancel part of an order. *(Payment part: Phase 2)* |
| 6 | When are farms paid? | Follow established marketplaces: 24 hours after pickup. *(Phase 2)* |
| 7 | Sales fee | 3% plus actual card cost, paid by the farm. *(Phase 2)* |
| 8 | CSA payments | Not settled. Needs legal, payment and terms work, including PayPal, other processors and cash. *(Phase 2)* |
| 9 | Online payments | All of them move to Phase 2. |
| 10 | Gardener home address | Shown only after the gardener accepts. Farms and CSAs are often homes too, so the rule covers every seller. |
| 11 | App | Phase 2, with a task to revisit how it works offline. |
| 12 | Who builds it? | Corey with Claude Code. |
| 13 | Release plan | Three releases. |
| 14 | Hosting (December 16) | Cloudflare Workers instead of Vercel. Cloudflare also serves DNS and the map tiles. Details in `PHASE-1-ENGINEERING.md` section 17. |

### Dream state delta

```
DECEMBER 16, 2026      END OF PHASE 1                    12-MONTH IDEAL
Release 1 built,  -->  US directory, real reservations,  Dense local areas with something
not yet live           CSA sign-ups, Restock             always fresh, payments, apps,
                                                         first countries beyond the US
```

Still missing after Phase 1: revenue, apps, other countries, and proof that a local area can sustain itself.

---

## 2. Releases

Dates are estimates that assume an early January start. The "move on when" numbers are **[REVIEW]** starting points.

| Release | Target | Move on when | Status (December 16, 2026) |
|---|---|---|---|
| **1. Find farms** | mid-February 2027 | 25 farms have claimed pages | Built and tested on a local computer. Not live. |
| **2. Reserve and join** | mid-April 2027 | 10 farms update stock weekly and 50 pickups are completed | Not started |
| **3. Grow the network** | mid-June 2027; market organizer tools may follow by mid-July | Results set the Phase 2 order | Not started |

Release 1 can't go live until its accounts, legal terms, USDA permission and final name are in place: `TODOS.md` items 1, 2, 3a, 3b and 3h.

**Recruiting:** the directory covers the US, but personal recruiting should focus on one or two areas **[REVIEW: which ones?]**. Seeded pages fill a map. They cannot update stock or accept a reservation, so only claimed, active sellers count toward the targets.

### Where every feature lands

Numbers match the original feature outline.

| # | Feature | Release | Change from the original |
|---|---|---|---|
| 1 | Sign up and sign in | 1 | Email and Google |
| 2 | Choose your role | 1 | |
| 3, 4, 5 | About, data promise, help | 1 | Pricing page says free during Phase 1 |
| 6, 7, 8 | Location, search, map and directory | 1 | |
| 9 | Seller profiles | 1 | Location privacy for every seller (section 5) |
| 33 | Claim your farm | 1 | Adds "remove this listing" |
| 10 | In season now | 2 | Needs real listings to link to |
| 11 | Favorites and alerts | 2 | Weekly email ships in Release 3 |
| 14 | Messages | 2 | Adds block and report |
| 15, 16 | Listings and stock | 2 | Counted per pickup date, with "repeat weekly"; pages update on reload |
| New | Tools for larger farms and CSAs | 2 | Staff logins, several pickup places, bulk edits, member and packing lists |
| 19 | Order ahead for pickup | 2 | Becomes a reservation; pay the farm directly |
| 20 | One cart across sellers | 2 | One cart creates a separate reservation per farm |
| 24 | Seller order dashboard | 2 | |
| 26 | Export your data | 2 | |
| 29 | Gardener selling basics | 2 | Start with the recruiting areas' states |
| 30 | CSA shares | 2 | Sign-up, waitlist, skips, pickup spots; farm records payments itself |
| W1 | Install to home screen | 2 | |
| 12 | Events | 3 | Stretch |
| 13 | Reviews | 3 | Requires a pickup the farm confirmed |
| 17, 18 | Say or type it, update by text | 3 | Share one parser |
| 22 | Stand QR sign | 3 | Shows today's stock and the farm's own payment options |
| 23 | Stand and market sales log | 3 | |
| 25 | Sales summary | 3 | Built from pickups and the sales log |
| 27, 28 | Restock and alerts | 3 | Buyer pays the gardener directly |
| 32 | Spreadsheet import | 3 | |
| W2 | Offline queue and "waiting to send" bar | 3 | |
| New | Market organizer tools | 3, last | Approve vendors, market-day attendance, notices, combined stock page |
| 21 | Card payments and payouts | Phase 2 | |
| 31 | Gift cards and gift shares | Phase 2 | These are prepaid money |
| W3 | Get the app page | Phase 2 | |

---

## 3. Architecture

```
Website forms -----------+
Text messages (Rel. 3) --+--> packages/domain --> Supabase Postgres
Offline queue (Rel. 3) --+    commands, the       (browsers can only read)
   via /api/v1           |    only writer
Scheduled jobs ----------+         |
                                   +--> notices --> Resend, Twilio
Hosting: Cloudflare Workers runs the website and scheduled jobs;
         Cloudflare Hyperdrive pools its database connections
Map tiles and photos: Cloudflare R2 (photos still open, section 15)
Phase 2: apps through /api/v1, payments
```

**Keep from the original spec:** the monorepo, shared command layer, RLS on every table, client-made IDs and stock history.

**Change:**

- Use two shared packages, `domain` and `db`, instead of ten.
- Build `/api/v1` in Release 3, when the offline queue needs it.
- All writes go through server commands.
- Don't build Stripe, payout or gift card tables in Phase 1.
- Store `country`, `currency` and `unit` now so other countries don't need a rewrite.

### Reservation states

```
requested --> confirmed --> ready --> picked_up
    |             |           |
    |             +-----------------> picked_up  (farm skips "ready")
    |             +-----------+-----> no_show
    +-------------+-----------+-----> cancelled  (by shopper or farm)
    +--> declined
    +--> expired
```

- `picked_up`, `cancelled`, `no_show`, `declined` and `expired` are final. One function checks every move, and the database rejects anything else.
- **Stock is held from `requested`** and returned on `declined`, `expired`, `cancelled` and `no_show`.
- A request expires after 24 hours or at the farm's cutoff, whichever comes first **[REVIEW]**.
- Farms can turn on automatic confirmation. Sellers who hide their address until acceptance cannot.
- **Partial cancellation:** shoppers can cancel single items or reduce quantities freely until the farm's cutoff. After that the farm must approve. Cancelling the last item cancels the reservation.
- The farm records how it was paid (cash, PayPal, other) or leaves it unpaid. This is a note for the farm, not a payment.

### Reserving across several farms

```
CART --> CHECK STOCK --> CONFIRM --> CHECK AGAIN, HOLD, SAVE --> NOTIFY
            |                            |                        |
     "Only 2 left"                 same messages;            retry, then
     "No longer available"         nothing saved for         show on the
     "Friday has closed"           that farm                 farm dashboard
```

Each farm's reservation succeeds or fails on its own, and the shopper sees the result for each. Within one farm it is all or nothing until the shopper accepts a smaller quantity or removes the item.

### CSA membership states

```
applied --> active --> ended
   |          |  ^
   |          v  |
   |         paused
   +--> waitlisted --> active
   +--> declined
active or paused --> cancelled
```

Share limits are enforced by the server, so the last share can't be given twice.

### Farm listing states

```
USDA record --> unclaimed --> claim pending --> claimed
                    |               |
                    |               +--> rejected, back to unclaimed
                    +--> removed on request (never re-imported)

claimed --> removed by an owner (Remove this page, on /sell/<id>; never re-imported)
```

An owner can remove their own page at any time by typing its name to confirm. It goes through the same steps as an approved removal request (description and address wiped, USDA sources suppressed), and every membership on the page is dropped. Removed pages no longer appear in "Your pages" or open for editing.

The monthly USDA refresh **must not** overwrite claimed pages or bring back removed ones. The original plan missed both. Removed records stay on a suppression list.

---

## 4. Paying the farm directly

1. Only **claimed and verified** sellers can show payment instructions. Otherwise a fake farm could collect money through our pages.
2. Each farm picks what it accepts: cash, check, or links and usernames for services such as PayPal or Venmo.
3. Reservation and CSA pages say clearly: "You pay the farm directly. Barn & Market doesn't handle this payment or refunds."
4. Nothing on the site says "paid" unless the farm recorded it.
5. No-shows: send a reminder the day before, return the stock when the window closes, and show the farm a shopper's recent no-show count **[REVIEW: limit after 3?]**.

---

## 5. Security and privacy

### Who sees a seller's location

Many farms and CSAs are also the producer's home.

| Location | Public view |
|---|---|
| Farmers market or public pickup site | Exact address |
| Claimed farm, stand or CSA | Farm chooses: exact, general area, or only after accepting |
| Unclaimed USDA farm or CSA | Town only, with "claim" and "remove this listing" links |
| Gardener | Town or general area; exact address after accepting, to a phone-verified shopper |

- Exact addresses live in a separate private table. They never enter public pages, page caches, search results, map data or logs.
- Place general-area pins at the town center. The original 1 km grid can still point to a single rural house.
- Round distances and strip location data from photos on upload.
- Hide the address again if an accepted reservation is cancelled.

### Threats

| Threat | Likelihood | Impact | Fix |
|---|---|---|---|
| Someone collects home addresses | High | High | Rules above, phone verification, daily limit on requests |
| Someone claims a farm that isn't theirs | Med | High | Code goes only to the contact on the public record; otherwise manual review |
| Fake farm collects payments | Med | High | Payment details only for verified sellers, plus a report link |
| User reads another farm's customers or orders | Med | High | RLS tests for every table and role |
| Spoofed text changes a farm's stock | Low | Med | Check Twilio's signature, limit texts to stock changes, send a confirmation with "reply UNDO" |
| Harassment through messages | Med | Med | Block, report, admin review |
| Text-message cost abuse | Med | Med | Turnstile, per-number and per-day limits, spending alert |
| Scripts hidden in profiles or imports | Med | Med | Plain text only, escaped output, safe spreadsheet exports |

Every admin action goes in an audit log: who, what, when and why.

### Regulated foods

- Sellers confirm they meet their state and local rules before listing eggs, meat, dairy or home-processed foods.
- **[REVIEW]** Block raw milk, alcohol, cannabis and live animals in Phase 1.

### Legal work before launch

None of this exists in the original plan. A lawyer should review it.

| Needed | Before |
|---|---|
| Terms of use, privacy policy, seeded-listing and removal policy | Release 1 |
| Confirmation that USDA directory data may be reused this way | Release 1 |
| Trademark search for the final name | Release 1 |
| Shopper and producer agreements: home addresses, direct payment, food safety responsibility, no-shows | Release 2 |
| CSA terms: shared crop risk, cancellation, farm closure, who holds the money | Release 2 |
| Confirmation that we owe no sales tax duties while we don't handle payment | Release 2 |
| Text-message consent and opt-out wording | Before the first text |
| Liability insurance decision | Release 2 |

---

## 6. Errors and recovery

Every command returns a named error. Catch-all handlers may log and re-raise, never swallow. Logs include the command, user ID, seller ID and request ID, but never addresses or message text.

| Where | What goes wrong | Error | Recovery | Person sees |
|---|---|---|---|---|
| Reserve | Item sold out | `SoldOutError` | Nothing saved for that farm | "Only 2 left. Reserve 2?" |
| Reserve | Cutoff passed | `CutoffPassedError` | Offer next window | "Friday pickup has closed" |
| Reserve | Tapped twice | `DuplicateRequest` | Return the first result | One reservation |
| Any change to an order | Order already moved on | `InvalidTransitionError` | Reload current state | "This order was already cancelled" |
| Any private action | Not the owner | `NotAuthorizedError` | Log and count | "You don't have access" |
| Any action | Session expired | `SessionExpiredError` | Keep the form, sign in, resume | Sign-in prompt |
| Database | Timeout or no connection | `DatabaseUnavailableError` | Retry reads once; never blindly retry writes | "Couldn't save. Try again." |
| Email | Resend fails or bounces | `EmailSendError`, `EmailBounced` | Retry 3 times, then alert | Dashboard still shows the order |
| Text | Twilio fails or number opted out | `SmsSendError`, `SmsOptedOut` | Fall back to email | Email instead |
| Text update | Can't tell which product | `AmbiguousProductError` | Change nothing and ask | "Cherry or slicing? Reply 1 or 2" |
| Text update | Unknown number | `UnknownSenderError` | Change nothing | How to connect a number |
| Offline queue | Server rejects a change | `QueuedChangeRejected` | Keep it in the list | Plain reason, with edit or discard |
| Offline queue | Phone storage cleared | `QueueUnavailable` | Warn before going offline | "Offline saving is off" |
| Photo upload | Too big, wrong type, cut off | `UploadRejected`, `UploadInterrupted` | Keep the form | Reason and retry |
| Import | Bad rows | `ImportRowError` | Stage the good rows | Error beside each row |
| USDA refresh | Format changed or download fails | `SeedSchemaError`, `SeedFetchError` | Stop and keep existing data | Nothing; team alerted |
| Map | Tiles don't load | `TileLoadError` | Show the list | List of farms |
| Location | Permission denied | `LocationDenied` | Ask for town or ZIP | Search box |
| Claim | Wrong or expired code | `ClaimCodeInvalid` | 5 tries, then manual review | Clear next step |

### Failure modes with no visible sign in the original plan

All are critical gaps until built and tested as described.

| Failure | Fix | Release |
|---|---|---|
| Two shoppers reserve the last item | Lock the listing row while holding stock | 2 |
| Confirmation never arrives | Save the notice with the order, retry, show failures on the dashboard | 2 |
| Scheduled reminder job stops running | Alert when a job misses its expected check-in | 2 |
| Offline sale and online reservation use the same stock | Allow the count below zero, mark it oversold, notify the farm | 3 |
| Phone clock is wrong, so an old status wins | Ignore times in the future and record server time too | 3 |
| Text changes the wrong product | Confirm every change by text, with UNDO | 3 |
| USDA refresh overwrites a claimed page | Refresh can only touch unclaimed rows | 1 |

---

## 7. Interaction edge cases

| Situation | Behavior |
|---|---|
| Stock or price changes while shopping | Recheck on submit, and show the change before reserving |
| Shopper leaves mid-form | Cart is kept on the device |
| Back button after reserving | Shows the reservation, not the form |
| No farms nearby | Show the nearest ones and invite the visitor to suggest a farm |
| Thousands of map results | Group pins and limit each response |
| Farm deletes a product with open reservations | Hide it from new shoppers; existing reservations keep a copy of the name and price |
| Farm cancels a whole pickup day | One action cancels all and notifies everyone |
| Farm closes its account mid-season | Block until open reservations are resolved; CSA members are notified |
| Pickup crosses a time zone or clock change | Store the farm's time zone and test both clock changes |
| Seller uses two tabs or devices | Stock changes are added up, not overwritten |
| Order for next week | Uses next week's stock and never changes this week's |
| Page left open for an hour | Shows "as of" time; stock is checked at checkout |

---

## 8. Testing

Tests run on temporary Supabase databases and the local PGlite database. Use a fixed clock and fake Twilio and Resend. The full path list is in `PHASE-1-ENGINEERING.md` section 9.

| Area | Must pass before release |
|---|---|
| Privacy (Rel. 1) | Every role tries to read every private table, and page caches are checked for addresses |
| Claims and seeding (Rel. 1) | Refresh run twice changes nothing; claimed and removed pages are untouched |
| Search and map (Rel. 1) | Typos, empty results, invalid ZIP, location denied |
| Reservations (Rel. 2) | 50 simultaneous requests for one item: exactly one succeeds |
| States (Rel. 2) | Every allowed and blocked move, plus partial cancellation and stock return |
| CSA (Rel. 2) | Last share, skips, waitlist, season end |
| Offline queue (Rel. 3) | Same change sent twice, rejected change, expired session, airplane mode on a real iPhone and Android phone |
| Parser (Rel. 3) | At least 200 real phrases collected from farmers, including unclear ones |
| Every release | Main shopper and seller paths on a phone-sized screen, plus accessibility checks |

- **The 2 a.m. Friday test:** reserve, cancel one item, cancel the rest, and confirm stock returns exactly to where it began.
- **Chaos test:** turn off email, texts and map tiles one at a time. Reservations must still work.

---

## 9. Performance

| Risk | Fix | Target (95% of requests) |
|---|---|---|
| Map search across the US | Location index, grouping, response limit | Under 500 ms |
| Farm dashboard loads orders one at a time | Fetch orders and items together | Under 500 ms |
| Weekly email to everyone at once | Send in batches that can resume | |
| Large photos on weak signal | Resize before upload and serve small sizes | Page usable within 3 seconds on slow 4G |

The website reaches Supabase through Cloudflare Hyperdrive, which pools connections, because many short requests could otherwise exhaust the database's connection limit. At 10x traffic, map search slows first. At 100x, database connections do.

---

## 10. Monitoring

**Weekly numbers:** claimed farms, farms updating stock, reservations, completed pickups, no-show rate, CSA sign-ups, repeat shoppers.

| Alert | First response |
|---|---|
| Error rate jumps after a release | Turn off the feature or roll back |
| Emails or texts failing | Check provider status; contact affected farms |
| Scheduled job missed | Run it again; jobs are safe to repeat |
| Access-denied spike | Check for scraping; tighten limits |
| Text spending over budget | Pause non-essential texts |
| Claim waiting over 2 days | Review it by hand |

Each order keeps a history of every change: who, when and from where. Admin screens cover claims, removals, reports, failed messages and a read-only order lookup.

---

## 11. Deployment and rollback

```
checks pass on preview --> merge --> database change --> deploy with feature off
      --> smoke test --> on for Corey --> on for pilot farms --> on for everyone

PROBLEM? --> turn feature off --> fixed? --> yes: investigate
                                    |
                                    no --> roll back to the previous Worker version
                                           (database stays: changes are compatible)
```

- Database changes are add first, switch code, remove later. Never rename or drop in the same release.
- Turn on point-in-time database recovery before Release 2, and practice one restore.
- After each release, check sign-in, search, a farm page and one test reservation in the first 5 minutes. Check alerts and failed messages after an hour.

### Before Release 1 goes live

Building started December 14, 2026, so these now gate launch rather than code.

1. Settle the product name and buy the domain. Changing public links later is hard.
2. Confirm USDA data reuse and download a sample.
3. Start text-message registration. Approval can take weeks.
4. Talk to 5 to 10 farmers about reservations, direct payment and address privacy.
5. Book the lawyer for Release 1 items.
6. Set up Supabase Pro and Cloudflare Workers Paid ($5 a month). Test databases and server-drawn pages need them.
7. Set a monthly budget. The earlier estimate was $100 to $250 a month, and Phase 1 has no sales income. Hosting now costs $5 a month on Cloudflare instead of about $20 per team member on Vercel Pro.

### Home page copy that no longer fits

Rewritten December 14, 2026 (`TODOS.md` item 3). Corey should still read the new wording. The approved design stays. These lines needed new wording because they describe Phase 2 or placeholder details:

| Mockup text | Problem |
|---|---|
| "Tompkins County, New York" and "of one county" | Placeholder; use the visitor's area |
| "Payouts go to your own bank" / "payouts to your own bank" | No payouts in Phase 1 |
| "[FEE PER SALE] per card sale" | No fee in Phase 1 |
| "Honor box, pay by phone" | Farm's own payment options only |
| "Pay up front or in installments" | Arranged directly with the farm |
| "Speak or type it from the field", text updates and spreadsheet import | Not live until Release 3 |

---

## 12. Not in Phase 1

| Item | Why |
|---|---|
| iOS and Android apps | Moved to Phase 2 |
| Online payments, payouts, fees, gift cards | Moved to Phase 2 |
| Countries outside the US | US first; needs separate data, privacy, tax and food rules |
| PowerSync | Offline approach will be revisited with the app |
| SNAP, member wallet, paid farm plan, text-to-order, delivery | Already excluded by the original plan |
| Languages other than English | Keep text translatable; translate later |
| "Paste your website link" import | Stretch in the original plan; needs legal review for some sites |

## 13. What already exists

Release 1 code (December 14 to 16, 2026): the website, the `domain` and `db` packages, a local setup that needs no accounts (`pnpm dev:local`), USDA and Census loading, and 138 automated tests. Where it differs from this plan is in `PHASE-1-ENGINEERING.md` sections 16 and 17.

Reusable planning work: the approved home page design, the domain rules and API outline in the website spec, the competitor research, and the Phase 2 payment design from this review. The system diagrams in the two technical research docs still show Stripe, the app and Vercel, so treat them as Phase 2 reference.

## 14. Long-term view

- **Reversibility: 4 out of 5.** Hard to undo: the product name, public farm page links and printed QR signs.
- **Debt accepted:** no revenue, manual claim reviews, and payment records that depend on farms entering them.
- **Knowledge risk:** one person holds all the context. Keep this plan, `PROJECT-INFO.md` and the runbook current.

## 15. Questions still open

1. Which one or two areas will you recruit in first?
2. What is the final product name?
3. Are the release targets in section 2 right?
4. Are the blocked foods, 24-hour expiry and no-show limit right?
5. Photos: Cloudflare R2 or Supabase Storage? Recommended: Supabase Storage for now, since it is one less service.
6. Is mid-July acceptable for market organizer tools, with the rest of Release 3 in mid-June?
7. **New, December 16:** `tooling/getrawmilk_scraper.py` copies GetRawMilk.com listings, including phone numbers, emails and addresses. Is that data meant for the directory? The sourcing rules allow only USDA data and links farms provide, GetRawMilk's terms haven't been checked, and section 5 proposes blocking raw milk in Phase 1.

## 16. Review summary

| Section | Result |
|---|---|
| Mode | Hold scope |
| Architecture | Mixed-cart payment flaw found; stock holds, states and refresh rules added |
| Errors | 19 cases mapped |
| Critical silent failures | 7 found, each with a fix and a release |
| Security | 8 threats, 3 with high impact plus cross-account data access |
| Edge cases | 12 documented |
| Deployment | Feature switches, rollback and release gates added |
| Open questions | 7, listed above (one added December 16) |
| Follow-up tasks | In `TODOS.md` |

## Sources

- [Stripe: capture a payment multiple times](https://docs.stripe.com/payments/multicapture)
- [Stripe: separate charges and transfers](https://docs.stripe.com/connect/separate-charges-and-transfers)
- [Stripe: how charges work in Connect](https://docs.stripe.com/connect/charges.md)
- [Stripe: account capabilities and cross-border transfers](https://docs.stripe.com/connect/account-capabilities.md)
- [Stripe: payout schedules](https://docs.stripe.com/connect/manage-payout-schedule)
- [Airbnb: getting paid](https://www.airbnb.com/help/article/3133)
- [PayPal: payments on hold](https://www.paypal.com/smarthelp/article/faq3297)
- [New York: marketplace provider sales tax](https://www.tax.ny.gov/pubs_and_bulls/publications/sales/marketplace.htm)
- [USDA local food directories](https://www.ams.usda.gov/node/6723)
- [OpenStreetMap: collective database guideline](https://osmfoundation.org/wiki/Community_Guidelines/Collective_Database_Guideline_Guideline)
- [UK GDPR Article 14](https://www.legislation.gov.uk/eur/2016/679/article/14)
- [Google Play: testing requirement for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
