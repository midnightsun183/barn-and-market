# MVP plan: reserve local food for pickup

*Written December 16, 2026. A 1 to 3 day build on top of what is already in the repo. Features come from [MASTER-FEATURE-LIST.md](../MASTER-FEATURE-LIST.md) and their IDs are in the tables. A few rules are taken from `docs/PHASE-1-PLAN.md` and `docs/PHASE-1-ENGINEERING.md` where they already fit; otherwise this plan stands on its own.*

## 1. What the MVP does

One path, start to finish:

```
FARMER                                       SHOPPER
sign in, create or claim a page    (built)
add products and prices
add a pickup time
set how many of each are available
                                             find the farm                      (built)
                                             open its page: pickup time, what's left
                                             reserve some items
get an email, confirm         <-----
                              ----->         get an email; now see the address
                                             and how to pay
hand over the food, take payment
mark it picked up
```

"Happy path" means these steps work and are safe: nobody sees a hidden address too early, stock can't go below zero, and only a farm's own people can change its products and reservations. Reminders, expiry, repeating schedules and other conveniences wait (section 5).

## 2. Already built

No work here. Check that each still works during the walkthrough in T16.

| Feature                                                      | IDs                                            | Where                                                                                                                                     | Status |
| ------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Sign in with an emailed code                                 | ACC-01                                         | `/sign-in`                                                                                                                              | Done   |
| Google sign-in                                               | ACC-04                                         | `/sign-in`. Code done December 16; the button shows once Google is set up (README, Go live, step 4, substep 4) and `GOOGLE_SIGN_IN=1` | QA     |
| Stay signed in                                               | ACC-09                                         | Cookies, refreshed by `apps/web/proxy.ts`                                                                                               | Done   |
| Choose your role                                             | ACC-07                                         | `/welcome`                                                                                                                              | Done   |
| Change your name, delete your account                        | SET-01 (name only), ACC-12                     | `/settings`                                                                                                                             | QA     |
| Farm, stand and CSA pages                                    | PRO-01 (no photos or hours yet), PRO-03        | `/s/[slug]`                                                                                                                             | QA     |
| Create a page                                                |                                                | `/sell/new`                                                                                                                             | QA     |
| Claim your farm                                              | PRO-09                                         | `/claim`, `/claim/[slug]`                                                                                                             | QA     |
| Location, search, map, kind filter                           | DIS-01, DIS-02, DIS-03, DIS-04                 | `/search`, home page                                                                                                                    | Done   |
| Claim and removal review                                     | ADM-01 (basic), ADM-03                         | `/admin`                                                                                                                                | QA     |
| Privacy, terms, "your data is yours", help, contact, pricing | PRV-01, PRV-03, HLP-01, HLP-02, HLP-03, PLN-03 | `/privacy`, `/terms`, `/your-data`, `/help`, `/contact`, `/pricing`                                                           | QA     |
| Pages search engines can read                                | SEO-01                                         | `app/sitemap.ts`, `app/robots.ts`                                                                                                     | Done   |

## 3. MVP features to build

Status is one of: Not started, In progress, Done. Update it as tasks finish.

| #   | Feature                                          | IDs                                  | Used by                            | Where                             | Tasks            | Status |
| --- | ------------------------------------------------ | ------------------------------------ | ---------------------------------- | --------------------------------- | ---------------- | ------ |
| M1  | Products with a unit and a price                 | CAT-01, CAT-02                       | Farmer                             | `/sell/[id]/products`           | T1, T3, T9       | Done   |
| M2  | Pickup times (date, hours, where)                | FUL-01, PRO-04                       | Farmer adds, shopper sees          | `/sell/[id]/pickups`, farm page | T1, T3, T10, T12 | Done   |
| M3  | How many are available for each pickup time      | CAT-04, INV-01                       | Farmer                             | `/sell/[id]/pickups/[pickupId]` | T1, T3, T11      | Done   |
| M4  | "Reserve for pickup" on the farm page            | ORD-01, PRO-05                       | Shopper                            | `/s/[slug]`                     | T6, T12          | Done   |
| M5  | Reserve form, with a note                        | ORD-01, ORD-07                       | Shopper                            | `/s/[slug]/reserve/[pickupId]`  | T4, T13          | Done   |
| M6  | Pay the farm at pickup (a "how to pay" note)     | Stands in for PAY-01 to PAY-04       | Farmer writes it, shopper reads it | `/sell/[id]`, `/orders/[id]`  | T1, T3, T8, T14  | Done   |
| M7  | Farm confirms, declines, marks picked up         | FUL-05, ORD-05                       | Farmer                             | `/sell/[id]/pickups/[pickupId]` | T4, T11          | Done   |
| M8  | Pick and pack list                               | FUL-03, FUL-04                       | Farmer                             | `/sell/[id]/pickups/[pickupId]` | T6, T11          | Done   |
| M9  | Your reservations, with cancel                   | ORD-04, ORD-05, ORD-08 (cancel only) | Shopper                            | `/orders`, `/orders/[id]`     | T4, T6, T14      | Done   |
| M10 | Exact address shown only after the farm confirms | GRD-07, applied to every seller      | Shopper                            | `/orders/[id]`                  | T1, T6, T14      | Done   |
| M11 | An email at each step                            | COM-03, ORD-03 (no reminders)        | Both                               | Notices job                       | T5, T15          | Done   |
| M12 | Seller tabs and a "new reservations" count       | ANA-01 (light)                       | Farmer                             | `/sell`, `/sell/[id]/*`       | T8               | Done   |

## 4. Rules for the MVP

1. **One reservation is one farm and one pickup time.** No cart across farms.
2. **No online payment.** The shopper pays at pickup. The farmer writes how ("Cash or Venmo @miller-farm"). Shoppers see that note only after the farm confirms. Every reserve and reservation page says: "You pay {farm} directly at pickup. Barn & Market doesn't handle this payment."
3. **The farm must confirm.** A hidden address is shown only after confirmation. This extends the CLAUDE.md rule for gardeners to every seller, as `PHASE-1-PLAN.md` section 5 already does.
4. **Stock is counted per product and pickup time.** The number is "how many more can be reserved". The farmer types it. A reservation lowers it, and a decline or cancel puts it back. It can never go below 0. Every change is written to `stock_events` in the same transaction. This follows CLAUDE.md architecture rules 6 and 7.
5. **Pickup times are one-off:** a date, a start and end time, and a short note saying where. There is no weekly repeat. Times are the farm's local clock times, stored without a time zone. "Today" means the date in US Eastern time, from one helper. Per-farm time zones come later.
6. **Reservations close when the pickup date has passed** (`pickup_on < today`). There is no cutoff and no expiry.
7. **Only claimed pages (`status = 'claimed'`) take reservations.** Unclaimed USDA pages don't change.
8. **Money is US dollars stored as whole cents.** Quantities are whole numbers from 1 to 999. Units are fixed ("lb" is a set price per pound). Weighing at pickup comes later.
9. **A farmer can't reserve from their own page.**
10. **Reservation states.** One function, `canMove(from, to, by)`, checks every move. Final states: `picked_up`, `declined`, `cancelled`.

| From          | To            | Who                           | Stock    | Email                              |
| ------------- | ------------- | ----------------------------- | -------- | ---------------------------------- |
| (new)         | `requested` | Shopper                       | Lowered  | Farm: `reservation_new`          |
| `requested` | `confirmed` | Farm                          |          | Shopper: `reservation_confirmed` |
| `requested` | `declined`  | Farm                          | Returned | Shopper: `reservation_declined`  |
| `requested` | `cancelled` | Shopper                       | Returned | Farm: `reservation_cancelled`    |
| `confirmed` | `picked_up` | Farm                          |          | None                               |
| `confirmed` | `cancelled` | Farm (for example, a no-show) | Returned | Shopper: `reservation_cancelled` |
| `confirmed` | `cancelled` | Shopper                       | Returned | Farm: `reservation_cancelled`    |

## 5. Not in the MVP

| Left out                                                        | IDs                    | Instead, for now                                                                                 |
| --------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| Card payments and payouts                                       | PAY-01 to PAY-04       | Pay at pickup (rule 2)                                                                           |
| One cart across farms                                           | ORD-02                 | Reserve from one farm at a time                                                                  |
| Photos                                                          | IMG-01 to IMG-03       | Pages keep the letter tile. Where photos are stored (R2 or Supabase Storage) is still undecided. |
| Weekly pickup schedules, order cutoffs, closed dates            | CAT-14, FUL-08, FUL-09 | The farmer adds each pickup time (stretch S3 adds a "repeat 4 weeks" box)                        |
| Pickup reminders, expiring unanswered requests                  | ORD-03 (reminders)     | The farmer answers by hand; requests stay open until answered or the date passes                 |
| Changing a reservation, removing single items                   | ORD-08, ORD-09         | Cancel and reserve again                                                                         |
| Messages                                                        | COM-01, COM-02         | The shopper can leave a note, including a phone number                                           |
| Favorites, back-in-stock alerts, weekly email                   | DIS-07, DIS-08, DIS-09 |                                                                                                  |
| In season now                                                   | DIS-06                 |                                                                                                  |
| CSA shares                                                      | CSA-01 to CSA-09       |                                                                                                  |
| Restock (gardener lots)                                         | GRD-01 to GRD-07       |                                                                                                  |
| Stand QR codes, sales log                                       | POS-01 to POS-03       |                                                                                                  |
| Reviews                                                         | REV-01 to REV-03       |                                                                                                  |
| Voice and text listing                                          | CAT-05, CAT-07         |                                                                                                  |
| Offline use, install to home screen                             | OFF-01 to OFF-05       |                                                                                                  |
| Inviting staff                                                  | TEAM-02                | Owner and staff memberships already work if added in the database                                |
| Export your data                                                | IMP-07                 |                                                                                                  |
| Cancelling open reservations when an account or page is deleted | ACC-16                 | Reservations stay, with the shopper's name copied onto them                                      |

## 6. Before you start

**Where to build and test.** Use `pnpm dev:local --fresh`. It needs no accounts. Any email signs in with the code `123456`. Emails print in the terminal. It includes the sample towns Ithaca, Trumansburg, Lansing and Dryden, NY. Run it with `--fresh` once after adding the migration in T1, because the local database only runs migrations when it is first created.

**Real Supabase (`pnpm dev`).** Reservation emails look up each person's email with the Supabase secret key. Fill in `SUPABASE_SECRET_KEY` in `apps/web/.env.local` (Supabase, then **Project Settings**, then **API Keys**, then **Secret keys**). Without `RESEND_API_KEY`, and with `SITE_ENV=development`, emails print in the terminal instead of being sent.

**Patterns to copy.** All of these are already in Release 1:

| What            | How                                                                                                                                                | Example to copy                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Every write     | A domain command: Zod input, an `allow` rule and `run`, in one transaction (`packages/domain/src/command.ts`)                                | `createSeller` in `packages/domain/src/commands/sellers.ts`  |
| Every read      | A query wrapped in `read(db, userId, ...)` so the access rules apply                                                                             | `getSellerToEdit` in `packages/domain/src/queries/people.ts` |
| Form to command | A server action in `apps/web/lib/actions.ts` that calls `run(command, input)`, then `after(sendWaitingEmail)` if the command queued an email | `beginClaim`                                                   |
| Forms           | `Form`, `Field`, `Submit` and `Hidden` in `apps/web/components/forms.tsx` show errors and keep typed values                              | `SellerForm`                                                   |
| Emails          | `addNotice(...)` inside the command, with a template in `packages/domain/src/notices/templates.ts`                                             | `startClaim` and `claim_code`                                |
| Signed-in pages | `requirePerson(next)` from `apps/web/lib/server.ts`. Private pages set `robots: { index: false }`.                                           | `app/sell/[id]/page.tsx`                                       |

**Dates.** The database driver turns a Postgres `date` into a JavaScript `Date` at local midnight, which can shift it by a day. Always read `pickup_on` as text: ``sql<string>`pd.pickup_on::text`.as("pickup_on")``. Compare it in SQL against the `today` string from T2.

## 7. Tasks

Day 1: data, rules and commands. Day 2: farmer screens. Day 3: shopper screens, emails, finish. Run `pnpm check` at the end of each day.

### Day 1: data, rules and commands

#### T1. Database migration

**File:** `packages/db/supabase/migrations/20261217000001_reservations.sql` (new).

**New type:** `public.order_status` as enum `('requested', 'confirmed', 'picked_up', 'declined', 'cancelled')`.

**New tables.** Every `id` is `uuid primary key default gen_random_uuid()`, every `seller_account_id` is `uuid not null references public.seller_accounts (id) on delete cascade`, and `created_at` and `updated_at` are `timestamptz not null default now()`, unless the table says otherwise.

| Table            | Columns                                                                                                                                                                                                                                                                                                                                                                                                                                                | Notes                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products`     | `id`, `seller_account_id`, `name text not null` (2 to 80 characters), `unit text not null` (1 to 20 characters), `price_cents int not null` (0 to 999999), `description text not null default ''` (500 characters at most), `archived_at timestamptz`, `created_at`, `updated_at`                                                                                                                                                    | Index on `(seller_account_id)`. The list of units is enforced in Zod, not the database, so adding a unit needs no migration.                                 |
| `pickup_dates` | `id`, `seller_account_id`, `pickup_on date not null`, `starts_at time not null`, `ends_at time not null`, `where_note text not null default ''` (200 characters at most), `deleted_at timestamptz`, `created_at`, `updated_at`                                                                                                                                                                                                       | Check `ends_at > starts_at`. Index on `(seller_account_id, pickup_on)`. Named to match the later weekly schedules in `PHASE-1-ENGINEERING.md` section 4. |
| `stock_days`   | `product_id uuid not null references products on delete cascade`, `pickup_date_id uuid not null references pickup_dates on delete cascade`, `seller_account_id`, `available int not null` (0 to 9999), `updated_at`                                                                                                                                                                                                                          | Primary key `(product_id, pickup_date_id)`.                                                                                                                  |
| `stock_events` | `id bigint generated always as identity primary key`, `seller_account_id`, `product_id uuid not null`, `pickup_date_id uuid not null`, `change int not null`, `available_after int not null`, `reason text not null` (one of `set`, `reserved`, `released`), `order_id uuid`, `actor_id uuid`, `created_at`                                                                                                                  | Append-only: no update or delete grants.                                                                                                                       |
| `orders`       | `id uuid primary key` (no default: the reserve page makes it), `seller_account_id`, `pickup_date_id uuid not null references pickup_dates`, `shopper_id uuid references profiles (id) on delete set null`, `shopper_name text not null` (1 to 80 characters), `note text not null default ''` (500 characters at most), `status order_status not null default 'requested'`, `total_cents int not null`, `created_at`, `updated_at` | Indexes on `(seller_account_id, pickup_date_id)` and `(shopper_id)`. `set null` keeps the farm's record if the shopper deletes their account.            |
| `order_items`  | `order_id uuid not null references orders on delete cascade`, `product_id uuid not null references products`, `seller_account_id`, `name text not null`, `unit text not null`, `price_cents int not null`, `quantity int not null` (1 to 999)                                                                                                                                                                                            | Primary key `(order_id, product_id)`. Name, unit and price are copied at reservation time so later edits don't change past reservations.                     |

**Changed table:** `alter table public.seller_accounts add column payment_note text not null default '' check (length(payment_note) <= 300);`

**Access rules,** in the same file. Migration `20261214000002_access_rules.sql` only covered the tables that existed then, so repeat its steps here:

1. For each new table: `enable row level security`; `revoke all ... from anon, authenticated` (Supabase grants new tables to them by default); `create policy writer ... to app_writer using (true) with check (true)`.
2. Reader access:

| Table            | `grant select ... to app_reader` | Policy `using (...)`                                                                                                                           |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `products`     | Yes                                | `exists (select 1 from public.seller_accounts s where s.id = seller_account_id) and (archived_at is null or app.is_member(seller_account_id))` |
| `pickup_dates` | Yes                                | The same, with `deleted_at is null`                                                                                                            |
| `stock_days`   | Yes                                | `exists (select 1 from public.seller_accounts s where s.id = seller_account_id)`                                                               |
| `stock_events` | Yes                                | `app.is_member(seller_account_id) or app.is_admin()`                                                                                           |
| `orders`       | Yes                                | `shopper_id = app.user_id() or app.is_member(seller_account_id) or app.is_admin()`                                                             |
| `order_items`  | Yes                                | `exists (select 1 from public.orders o where o.id = order_id)`. The orders rule applies inside the subquery.                                   |

3. Address after confirmation: add a second policy to `private_places`:
   ```sql
   create policy read_confirmed_shopper on public.private_places for select to app_reader
     using (exists (select 1 from public.places p join public.orders o on o.seller_account_id = p.seller_account_id
                    where p.id = place_id and o.shopper_id = app.user_id() and o.status in ('confirmed', 'picked_up')));
   ```
4. Writer grants: `insert, update` on `products`, `pickup_dates`, `stock_days` and `orders`; `insert` on `stock_events` and `order_items`. `seller_accounts` already allows updates.
5. `grant usage on all sequences in schema public to app_writer;` again, for the new `stock_events` sequence.
6. Add the `touch` trigger (`app.touch_updated_at`) to `products`, `pickup_dates`, `stock_days` and `orders`, as the foundation migration does.

**Then:** run `pnpm db:types` to regenerate `packages/db/src/types.ts`, run `pnpm dev:local --fresh`, and, for the real project, paste the file into the Supabase SQL editor and run it.

**Done when** the new tables appear in `packages/db/src/types.ts` and the local site starts.

#### T2. Rule helpers

**File:** `packages/domain/src/rules/shop.ts` (new), exported from `packages/domain/src/rules/index.ts`. These are plain functions with no database access, so pages can import them through `@bam/domain/rules`.

| Helper                                           | Behavior                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UNITS`, `UNIT_LABEL`                        | `each`, `dozen`, `half_dozen`, `lb`, `oz`, `bunch`, `head`, `pint`, `quart`, `half_gallon`, `gallon`, `jar`, `bag`, `box`. Labels: "each", "dozen", "half dozen", "lb", "oz", "bunch", "head", "pint", "quart", "half gallon", "gallon", "jar", "bag", "box". |
| `toCents(text)`                                | `"3.50"` and `"$3.50"` give 350, `"3"` gives 300. Anything else, or more than 9999.99, gives `null`.                                                                                                                                                                              |
| `formatCents(350)`                             | `"$3.50"`                                                                                                                                                                                                                                                                               |
| `todayEastern(now)`                            | `"2026-12-20"`, using `Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" })`                                                                                                                                                                                                |
| `formatPickup({ pickupOn, startsAt, endsAt })` | `"Saturday, December 20 · 9:00 AM to 12:00 PM"`. Format the date with `timeZone: "UTC"` so it never shifts a day.                                                                                                                                                                    |
| `canMove(from, to, by)`                        | `true` only for the rows of the table in section 4, rule 10. `by` is `"farm"` or `"shopper"`.                                                                                                                                                                                     |
| `STATUS_LABEL`                                 | `requested`: "Waiting for the farm", `confirmed`: "Confirmed", `picked_up`: "Picked up", `declined`: "Declined", `cancelled`: "Cancelled"                                                                                                                                       |

**Tests:** add cases to `packages/domain/test/rules.test.ts` for `toCents` (good and bad input), `formatPickup`, and `canMove` (every allowed row, plus `picked_up` to `cancelled` and a shopper confirming, which must be refused).

**Done when** `pnpm test` passes.

#### T3. Farmer commands

**File:** `packages/domain/src/commands/shop.ts` (new), exported from `packages/domain/src/commands/index.ts`. All five use `allow: { memberOf: (input) => input.sellerId }`.

| Command              | Input                                                                                                                                                                                                                | What it does                                                                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `saveProduct`      | `sellerId`; `productId` (optional); `name` (2 to 80); `unit` (one of `UNITS`); `price` (text, run through `toCents`; error "Please enter a price like 3.50."); `description` (500 at most, optional) | Without `productId`, inserts a product (at most 200 active per seller). With it, updates the product, which must belong to this seller and not be archived (else `NotFoundError`). Returns `{ id }`.                                  |
| `archiveProduct`   | `sellerId`, `productId`                                                                                                                                                                                          | Sets `archived_at`. The product leaves the farm page and the quantities form. Past reservations keep their own copy of name and price.                                                                                                    |
| `addPickupDate`    | `sellerId`; `date` (`YYYY-MM-DD`, from today to 90 days ahead); `startsAt` and `endsAt` (`HH:MM`, end after start); `whereNote` (200 at most, default "At the farm")                                   | Inserts a `pickup_dates` row (at most 20 upcoming per seller). Returns `{ id }`.                                                                                                                                                        |
| `removePickupDate` | `sellerId`, `pickupDateId`                                                                                                                                                                                       | Refuses with "Cancel or finish its reservations first." if any `requested` or `confirmed` reservation uses it. Otherwise sets `deleted_at`.                                                                                           |
| `setStock`         | `sellerId`, `pickupDateId`, `items: [{ productId, available }]` (`available` from 0 to 9999)                                                                                                                 | Checks that the pickup time and each product belong to this seller and are live. Upserts each `stock_days` row. When the number changed, inserts a `stock_events` row with `change = new - old`, `reason = 'set'` and `actor_id`. |

**Also:** add `paymentNote` (300 characters at most, default `""`) to `details` in `packages/domain/src/commands/sellers.ts`, and save it to `seller_accounts.payment_note` in `createSeller` and `updateSeller`.

**Done when** the commands typecheck and are covered by T7.

#### T4. Reservation commands

**File:** `packages/domain/src/commands/reservations.ts` (new), exported from `packages/domain/src/commands/index.ts`. Put the table from section 4, rule 10, in a comment at the top.

**New error** in `packages/domain/src/errors.ts`: `PickupClosedError`, with code `pickup_closed` and the message "This pickup time has closed."

**`placeReservation`** (`allow: "signed-in"`)

Input:

- `orderId` (uuid). The reserve page makes it when it loads, so a double tap can't reserve twice.
- `pickupDateId`.
- `shopperName` (1 to 80).
- `note` (500 at most, optional).
- `items: [{ productId, quantity }]` (`quantity` from 0 to 999). Zeros are dropped. If nothing is left, it's a field error on `form`: "Choose at least one item."

Steps, in one transaction:

1. If an order with this `orderId` already exists for this shopper, return `{ orderId }` and change nothing.
2. Apply `limit(ctx.trx, ctx.now, "reserve:" + shopperId, 20, 60)`.
3. Load the pickup time and its seller. Throw `NotFoundError` if it's deleted or the seller isn't `claimed`. Throw `PickupClosedError` if `pickup_on < todayEastern(now)`.
4. If the shopper is a member of this seller, refuse with an `InvalidInputError` on `form`: "You can't reserve from your own page." Don't use `NotAuthorizedError`; the access tests read that as "this role may not use the command".
5. Load the products: this seller's, not archived. A missing one is a field error on `quantity.<productId>`: "No longer available."
6. Lock this pickup time's `stock_days` rows for these products (`for update`), ordered by `product_id`, so two shoppers can't block each other. For each item where `available < quantity`, add a field error on `quantity.<productId>`: "Only N left." or "Sold out." If there are any errors, throw one `InvalidInputError` with all of them, so nothing is saved.
7. Lower `available`. Insert `stock_events` rows with `reason = 'reserved'` and the `order_id`.
8. Insert the `orders` row (`requested`, with `total_cents`) and its `order_items`, copying name, unit and price.
9. For each member of the seller, call `addNotice` with kind `reservation_new`, `to: { profileId }` and key `reservation_new:<orderId>:<profileId>`.

Returns `{ orderId }`.

**`updateReservation`** (farm; `allow: { memberOf: (input) => input.sellerId }`)

Input: `sellerId`, `orderId`, and `to`, one of `confirmed`, `declined`, `picked_up` or `cancelled`.

1. Load the order `for update`, matching both `id` and `seller_account_id`. Throw `NotFoundError` if there's no match.
2. If `canMove(status, to, "farm")` is false, throw `InvalidTransitionError`.
3. Update the status. On `declined` or `cancelled`, release the stock (helper below).
4. Queue the shopper's email from the table in section 4. Skip it if `shopper_id` is null. Key: `<kind>:<orderId>`.

**`cancelReservation`** (shopper; `allow: "signed-in"`)

Input: `orderId`.

1. Load the order `for update` where `id` matches and `shopper_id` is the person asking. Throw `NotFoundError` otherwise.
2. Check `canMove(status, "cancelled", "shopper")`.
3. Update the status and release the stock.
4. Queue `reservation_cancelled` to each farm member.

**`releaseStock(trx, order, actorId)`** is a helper in the same file. For each item it adds the quantity back to its `stock_days` row and writes a `stock_events` row with `reason = 'released'` and the `order_id`.

**Done when** the commands typecheck and are covered by T7.

#### T5. Email templates

**File:** `packages/domain/src/notices/templates.ts`. Add each kind to `NoticeData` and `templates`, in plain text like the existing ones. The command builds the item lines (for example "2 × Eggs (dozen)") into one `items` string, so the templates stay simple. Addresses and payment notes stay out of emails; they sit behind sign-in on `/orders/[id]`.

| Kind                      | To               | Subject                            | Body                                                                                                                                               |
| ------------------------- | ---------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reservation_new`       | Each farm member | New reservation for {when}         | "{shopper} reserved:\n{items}\nNote: {note}\n\nConfirm or decline: {site}/sell/{sellerId}/pickups/{pickupDateId}"                                  |
| `reservation_confirmed` | Shopper          | {farm} confirmed your reservation  | "Pickup: {when}, {where}.\nYou pay {farm} directly at pickup.\nSee the address and how to pay: {site}/orders/{orderId}"                            |
| `reservation_declined`  | Shopper          | {farm} can't fill your reservation | "{farm} can't fill your reservation for {when}. Nothing is owed. See what else they have: {site}/s/{slug}"                                         |
| `reservation_cancelled` | The other side   | Reservation for {when} cancelled   | "{who} cancelled the reservation for {when}.\n{link}". The link goes to the pickup page for the farm and to `/orders/{orderId}` for the shopper. |

**Done when** each kind renders in a T7 test.

#### T6. Queries

**File:** `packages/domain/src/queries/shop.ts` (new), exported from `packages/domain/src/index.ts`. Every query runs inside `read(db, userId, ...)`, so the access rules from T1 decide what comes back.

| Query                                                     | Used by                  | Returns                                                                                                                                                                                                            |
| --------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getShop(db, userId, sellerId, today)`                  | Farm page (T12)          | Up to 6 upcoming pickup times (not deleted, `pickup_on >= today`, in date and time order). Each comes with its products whose `available > 0`: name, unit, price, description, available.                      |
| `getReserveForm(db, userId, slug, pickupDateId, today)` | Reserve page (T13)       | The seller (id, name, slug, claimed), the pickup time, whether it has closed, and its products with `available > 0`. `null` if there's no such pickup time.                                                    |
| `sellerProducts(db, userId, sellerId)`                  | Products page (T9)       | Active products, sorted by name                                                                                                                                                                                    |
| `sellerProduct(db, userId, sellerId, productId)`        | Product edit page (T9)   | One active product, or `null`                                                                                                                                                                                    |
| `sellerPickupDates(db, userId, sellerId, today)`        | Pickups page (T10)       | Upcoming pickup times, each with counts of `requested` and `confirmed` reservations                                                                                                                            |
| `sellerPickupDate(db, userId, sellerId, pickupDateId)`  | Pickup detail page (T11) | The pickup time. One row per active product with `available` and `reserved` (the sum of `requested` and `confirmed` quantities). The reservations with their items, newest first. Pack totals per product. |
| `newReservationCounts(db, userId)`                      | `/sell` (T8)           | For each of this person's farms, how many reservations are `requested`                                                                                                                                           |
| `myReservations(db, userId)`                            | `/orders` (T14)        | This person's reservations: farm name and slug, pickup time, status and total. Upcoming first, then past.                                                                                                          |
| `getReservation(db, userId, orderId)`                   | `/orders/[id]` (T14)   | The reservation, its items, the farm, the pickup time and its note. Only when `confirmed` or `picked_up`: the address (`places.public_address`, otherwise `private_places.address`) and `payment_note`.  |

**Done when** the queries typecheck and are covered by T7.

#### T7. Tests

**`packages/domain/test/access.test.ts`.** Its two tests find tables and commands by themselves, so they fail until these changes are made:

1. In `beforeAll`, right after `mine` is created: the owner adds a product, adds a pickup time for tomorrow and sets its stock to 10. Then `stranger` reserves 1.
2. Add to `tables`:

   - `products`, `pickup_dates`, `stock_days`: `["some", "some", "some", "some"]`
   - `stock_events`: `["none", "none", "some", "some"]`
   - `orders`, `order_items`: `["none", "some", "some", "some"]`

   `private_places` stays `["none", "none", "some", "none"]`, because the stranger's reservation hasn't been confirmed.
3. Add to `who`, with input that passes Zod:

   - `saveProduct`, `archiveProduct`, `addPickupDate`, `removePickupDate`, `setStock` and `updateReservation`: `["owner"]`, using `sellerId: mine.id` and the made-up `id` for everything else.
   - `placeReservation` and `cancelReservation`: `signedIn`.

**`packages/domain/test/reservations.test.ts`** (new). Use `createWorld()` from `./setup.ts`, as `farms.test.ts` does. Cover these in order:

1. The owner creates a farm with a hidden address (`visibility: "on_acceptance"`), adds "Eggs" (dozen, 6.00), adds a pickup time for tomorrow and sets 10.
2. A shopper reserves 4. Available is now 6, the order is `requested`, and one `reservation_new` notice is pending.
3. Sending the same `orderId` again returns the same order, and available stays 6.
4. A second shopper asks for 7 and gets `invalid_input` with "Only 6 left.". Nothing is saved.
5. Before confirmation, `getReservation` has no address. The owner confirms. Now `getReservation` shows the address, and a `reservation_confirmed` notice is queued.
6. The owner marks it `picked_up`. The shopper's cancel is now refused.
7. A second reservation cancelled by its shopper puts its stock back.
8. The owner can't reserve from their own page.
9. A pickup time moved to yesterday (update `pickup_on` directly in the test database) can't be reserved: `pickup_closed`.

**Done when** `pnpm test` passes.

### Day 2: farmer screens

#### T8. Seller tabs, payment note and the `/sell` list

- **Tabs.** Add `apps/web/components/seller-tabs.tsx`, a server component that takes `sellerId` and the current tab. It shows three links:

  - "Your page": `/sell/[id]`
  - "Products": `/sell/[id]/products`
  - "Pickups & reservations": `/sell/[id]/pickups`

  Mark the current one with `aria-current="page"`. Show it under the title on `/sell/[id]` and on every new `/sell/[id]/*` page.
- **Payment note.** In `SellerForm` (`apps/web/components/forms.tsx`), add a field:

  - name: `paymentNote`
  - label: "How people pay you"
  - hint: "Shoppers see this after you confirm their reservation. For example: Cash or Venmo @miller-farm."
  - `maxLength`: 300

  Add `s.payment_note` to the `select` in `getSellerToEdit`.
- **Address choice.** In the same form, the option "Only people whose reservation I accept" has the hint "Reservations are coming later. Until then, we show your town only." Change it to "Shoppers see it after you confirm their reservation."
- **`/sell` list** (`apps/web/app/sell/page.tsx`). Next to each farm's View and Edit chips, add "Products" and "Pickups" chips. When `newReservationCounts` is above 0, add a chip "{n} new reservation(s)" that links to `/sell/[id]/pickups`.

**Done when** a farmer can move between the tabs, save a payment note, and see the new-reservation chip.

#### T9. Products page

**Routes:**

- `apps/web/app/sell/[id]/products/page.tsx`: the list and the "add" form.
- `apps/web/app/sell/[id]/products/[productId]/page.tsx`: edit and remove.

**How it's reached:** the "Products" tab.

**Both pages** check the ID format the way `/sell/[id]` does, then call `requirePerson(<this path>)` and `getSellerToEdit`. They show a 404 for anyone who isn't a member, and set `robots: { index: false }`.

**List page:**

- Heading "Products". Each product shows its name, "$6.00 / dozen", the first line of its description, and an "Edit" link.
- If there are none: "Add what you sell. You'll set how many are available for each pickup time."
- Below the list, `ProductForm`:

  - Name
  - Unit: a select built from `UNIT_LABEL`
  - Price: text with `inputMode="decimal"`, hint "Per unit, in dollars."
  - Description: optional textarea, 500 characters at most
  - Submit: "Add product"

  On success, redirect back to the list, which then shows the new product.

**Edit page:**

- The same `ProductForm`, filled in, with the submit button "Save". It redirects to the list.
- A separate small form with a `btn-line` button, "Remove this product". It calls `archiveProduct` and redirects to the list.

**Actions** in `apps/web/lib/actions.ts`: `saveProductAction` and `archiveProductAction`.

**Done when** adding, editing and removing a product work, and a non-member opening either URL gets a 404.

#### T10. Pickup times page

**Route:** `apps/web/app/sell/[id]/pickups/page.tsx`.

**How it's reached:** the "Pickups & reservations" tab, and the `/sell` chips.

**The list** comes from `sellerPickupDates`. Each pickup time shows:

- `formatPickup(...)`
- the where note
- "{n} waiting · {m} confirmed"
- a link to its detail page

If there are none: "Add a pickup time so shoppers can reserve."

**If the farm has no products yet,** show "Add your products first" above the form, linking to the Products tab.

**`PickupDateForm`:**

- Date: `type="date"`, `min` set to today
- Starts: `type="time"`, default 09:00
- Ends: `type="time"`, default 12:00
- Where: text, default "At the farm", hint "Where shoppers collect, like 'Farm stand at the end of our drive' or 'Ithaca Farmers Market, booth 12'."
- Submit: "Add pickup time"

On success it redirects to the new pickup time's detail page, so the farmer sets quantities next.

**Action:** `addPickupDateAction`.

**Done when** a pickup time can be added and shows in the list.

#### T11. Pickup time detail: reservations, quantities, pack list

**Route:** `apps/web/app/sell/[id]/pickups/[pickupId]/page.tsx`.

**How it's reached:** from the pickups list, and from the `reservation_new` email.

**Data:** `sellerPickupDate`. Show a 404 if it's `null`.

Three sections, in this order:

1. **Reservations.** This comes first because it's what the email links to.

   - Grouped as "Waiting for you" (`requested`), "Confirmed", and "Done" (`picked_up`, `declined`, `cancelled`, inside a closed `<details>`).
   - Each card shows the shopper's name, the items ("2 × Eggs, dozen"), the total, the note and when it was made.
   - Buttons: each is its own small form posting `updateReservationAction`, with hidden `sellerId`, `orderId` and `to`.
     - `requested`: "Confirm" (`btn-dark`) and "Decline" (`btn-line`)
     - `confirmed`: "Picked up" (`btn-dark`) and "Cancel" (`btn-line`)
2. **What's available** (`StockForm`).

   - One row per active product: name and unit, "{n} reserved", and a number input named `available.<productId>` (min 0, max 9999, filled with the current number; blank counts as 0).
   - One button, "Save quantities".
   - Hint: "How many more people can reserve. Reservations lower this number for you."
   - The action turns the `available.*` fields into `items` and calls `setStock`. It shows "Saved." on success.
3. **Pick and pack list.**

   - A table with each product's total quantity across `requested` and `confirmed` reservations.
   - Below it, the confirmed reservations by shopper name, with their items.
   - Add Tailwind's `print:hidden` to the header, the tabs and the forms, so the browser's Print gives a clean sheet.

At the bottom, a "Remove this pickup time" form. It calls `removePickupDate` and returns to the list, or shows the refusal message if reservations are still open.

**Actions:** `updateReservationAction`, `saveStockAction` and `removePickupDateAction`. `updateReservationAction` calls `after(sendWaitingEmail)` on success.

**Done when** the farmer can set quantities and confirm, decline, mark picked up and cancel, and the numbers update after each.

### Day 3: shopper screens, emails, finish

#### T12. Farm page: "Reserve for pickup"

**File:** `apps/web/app/s/[slug]/page.tsx`. When the seller is claimed, also load `getShop`.

**New section,** below the details grid and above the "Is this your farm?" box:

- Heading "Reserve for pickup", with the line "Reserve now, pay {farm} at pickup."
- One card per upcoming pickup time:
  - the `formatPickup(...)` line
  - the where note
  - its products ("Eggs · $6.00 / dozen · 6 left")
  - a "Reserve" button linking to `/s/[slug]/reserve/[pickupId]`
- If no pickup time has anything left:
  - visitors don't see the section
  - the page's own farmer (`isMine`) sees "Add a pickup time so shoppers can reserve.", linking to `/sell/[id]/pickups`

**Done when** a pickup time with stock appears on the farm page with a working Reserve button.

#### T13. Reserve page

**Route:** `apps/web/app/s/[slug]/reserve/[pickupId]/page.tsx`.

**How it's reached:** the Reserve button.

**Access:**

- Call `requirePerson("/s/<slug>/reserve/<pickupId>")`, so a signed-out shopper signs in and comes back here.
- Set `robots: { index: false }`.
- Data is `getReserveForm`. Show a 404 if it's `null`. If the pickup time has closed, say "This pickup time has closed." and link back to the farm page.

**Page:**

- Title "Reserve from {farm}".
- A line with when and where. It shows the town only; the exact address comes after confirmation.

**`ReserveForm`:**

- Hidden `orderId`: `crypto.randomUUID()`, made on the server when the page renders, so a double tap sends the same ID. Hidden `pickupDateId`.
- One number input per product, named `quantity.<productId>`, with min 0, max = available and default 0. Label: "Eggs · $6.00 / dozen · 6 left".
- "Your name": required, 80 characters at most, filled in from the profile's `display_name`. Hint: "So the farm knows who's picking up."
- "Note": optional, 500 characters at most. Hint: "Anything the farm should know, like a phone number for pickup day."
- The line "You pay {farm} directly at pickup. Barn & Market doesn't handle this payment." (use `SITE_NAME`).
- Submit: "Reserve".

**`reserveAction`:**

1. Turns the `quantity.*` fields into `items`.
2. Runs `placeReservation`.
3. On success, calls `after(sendWaitingEmail)` and redirects to `/orders/<orderId>?new=1`.

Field errors such as "Only 4 left." show under the matching product, and the form keeps what was typed.

**Done when** a shopper can reserve and land on their reservation, and asking for more than is left shows "Only N left." and saves nothing.

#### T14. Your reservations

**Routes:** `apps/web/app/orders/page.tsx` and `apps/web/app/orders/[id]/page.tsx`. `/orders` is one of the URLs that must never change (CLAUDE.md rule 8). Both pages call `requirePerson` and set `robots: { index: false }`.

**`/orders`** ("Your reservations"):

- Upcoming reservations (`requested` or `confirmed`, and `pickup_on >= today`) first, then the rest.
- Each row: farm name, when, `STATUS_LABEL`, total, and a link to the detail page.
- If there are none: "No reservations yet.", with a link to `/search`.

**`/orders/[id]`** (from `getReservation`; a 404 if `null`):

- With `?new=1`, a banner: "Reserved. {farm} will confirm by email."
- Status, when, where note, items with prices, total, and the shopper's note.
- When `confirmed` or `picked_up`:
  - "Address: ..." with the same "Get directions" link as the farm page
  - "How to pay: {payment_note}", or "Ask the farm at pickup." if it's empty
- When `requested`: "{farm} will share the address when they confirm."
- The payment line from rule 2.
- When `requested` or `confirmed`, a "Cancel reservation" form. It calls `cancelReservationAction` and comes back here with "Cancelled."

**Navigation:**

- In `apps/web/components/shell.tsx`, when someone is signed in, add a "Reservations" link (`/orders`) before "Account". Add it to the phone menu too (`apps/web/components/phone-menu.tsx`).
- On `/settings`, add a "Your reservations" link.

**Done when** the shopper sees the status change after the farmer acts, sees the address only after confirmation, and can cancel.

#### T15. Wire up the emails

- Every action whose command queues an email calls `after(sendWaitingEmail)` when the command succeeds: `reserveAction`, `updateReservationAction` and `cancelReservationAction`. This copies `beginClaim`.
- With `pnpm dev:local`, emails print in the terminal. On real Supabase they need `SUPABASE_SECRET_KEY`, and `RESEND_API_KEY` to actually send (section 6).

**Done when** all four emails appear at the right steps during T16, with working links.

#### T16. Walk through it

1. Run `pnpm dev:local --fresh`.
2. **Browser A** (farmer):
   1. Sign in as `farmer@example.test` with code `123456` and choose "I run a farm, stand, CSA or market".
   2. On "Create your farm page", enter Test Farm in Ithaca, NY, with the address "12 Orchard Rd", and choose "Only people whose reservation I accept".
   3. Add a payment note.
3. **Products:** add Eggs ($6, dozen), Honey ($12, jar) and Kale ($3, bunch).
4. **Pickups:** add tomorrow, 9:00 to 12:00, "Farm stand at the end of the drive". Set the quantities to 6, 4 and 10.
5. **Browser B** (shopper, in a private window): sign in as `shopper@example.test`, go to `/search?q=Ithaca`, open Test Farm, check the pickup time shows, and reserve 2 eggs and 1 honey. The terminal prints the "New reservation" email.
6. **B:** `/orders/[id]` says "Waiting for the farm" and shows no address.
7. **A:** `/sell` shows "1 new reservation". Confirm it. The terminal prints the "confirmed" email. **B:** the address and payment note now show.
8. **B:** try to reserve 5 eggs. It says "Only 4 left."
9. **A:** mark it "Picked up". **B:** the status says "Picked up" and there's no cancel button.
10. **B:** reserve 1 kale, then cancel it. The kale goes back to 10, and the farmer's "cancelled" email prints.
11. **A:** the pack list totals match the open reservations.
12. Run `pnpm check` and `pnpm --filter @bam/web cf:build`.
13. On real Supabase: run the T1 migration in the SQL editor, fill in `SUPABASE_SECRET_KEY`, and repeat steps 2 to 10 with two real email addresses.

**Done when** every step behaves as written.

#### T17. Update the docs

- `docs/MASTER-FEATURE-LIST.md`: in the Status column, put "Built" on the section 2 rows you checked and "MVP" on the section 3 rows.
- `CLAUDE.md`, Status section: say that reservations for pickup are built, and list what's left out (section 5).
- `TODOS.md`: add the section 5 items you want next. Pickup reminders and expiring unanswered requests come first.

## 8. If time is left

| #  | Stretch                                                        | Where                                                                                                                                                                                         | Status      |
| -- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| S1 | "Taking reservations" label on search cards, plus a filter     | `searchDirectory` in `packages/domain/src/queries/directory.ts`: an `exists` subquery for an upcoming pickup time with `available > 0`. Show the label in `components/listing.tsx`. | Not started |
| S2 | "Copy quantities from the last pickup time" button             | The pickup detail page (T11): fills the quantities form from the most recent earlier pickup time                                                                                              | Not started |
| S3 | "Repeat weekly for 4 weeks" checkbox when adding a pickup time | `addPickupDate` makes 4 rows, one a week apart                                                                                                                                              | Not started |

## 9. After the MVP

In order: pickup reminders and expiring unanswered requests (a scheduled job in `apps/web/lib/schedule.ts`), photos, weekly pickup schedules, messages, favorites and back-in-stock alerts, CSA shares, then online payments.

## 10. As built (December 18, 2026)

M1 to M12 are built, covered by `packages/domain/test/reservations.test.ts` and the access tests, and walked through in a browser (T16) on `pnpm dev:local`. `pnpm check` and `cf:build` pass. T16 step 13 (real Supabase) is still to do.

Decided in the plan review, and different from sections 3 to 7 above:

1. **Pickups away from home don't reveal the address.** `pickup_dates.at_farm` ("This pickup is at my address", on by default). The address is shown only for pickups at the farm.
2. **The address shows only while the reservation is `confirmed`**, not after `picked_up`. The payment note stays visible.
3. **The address shows only if the seller chose "Only people whose reservation I accept".** As first written, the access rule would also have shown the address of sellers who chose "Nobody".
4. **Removing a page cancels its open reservations** and emails each shopper. **Deleting an account cancels that shopper's open reservations** and emails the farm. This covers part of ACC-16.
5. **A shopper keeps seeing pickup times they reserved for** (policy `read_reserved`), so past reservations stay listed after a farm leaves, shown as "A farm that has left".
6. **Double taps:** `placeReservation` takes the shopper's rate-limit lock before checking whether the order exists, so two taps can't both reserve. An order ID that belongs to someone else is `not_found`.
7. **Old quantities forms:** the stock form sends the number it showed (`was.<productId>`), and `setStock` saves only rows the farmer changed, so it can't undo a reservation made in the meantime.
8. **An unanswered request for a past day** says "Not confirmed", not "Waiting for the farm".
9. **The payment note** is part of the seller form ("Getting paid"), not a separate command.
10. **The first reservation saves the shopper's name** to their profile if it was empty, so the reserve form fills it in next time.
11. **`pnpm dev:local` never sends real email**, even if `apps/web/.env.local` has `RESEND_API_KEY`. Emails print in the terminal, as section 6 says.

Also added for the screens: a "Reserve for pickup · Sat, Dec 19" link near the top of the farm page, steppers and a running total on the reserve form, confirm dialogs for Decline, the farm's Cancel and the shopper's Cancel, and a print layout for the pack list that names the farm.
