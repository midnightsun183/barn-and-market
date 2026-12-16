# Feature outline: Phase I (MVP) for the website and companion app

> **Updated December 14, 2026:** [PHASE-1-PLAN.md](../PHASE-1-PLAN.md) replaces this document's scope, payments and schedule. Phase 1 is a US website with no online payments. Apps and payments are Phase 2.

*Working name: **[AppName]** (placeholder until a name is chosen). Drafted December 13, 2026. Features only: no architecture, no security design. The target is an ambitious Phase I that a small team can realistically build in **one month**. Sources are the [Product vision (v2)](Product%20vision%20-%20the%20farm%20network%20app.md), the [Local food marketplace software landscape](Local%20food%20marketplace%20software%20landscape.md) report and its notes, plus a direct look at [LocalHarvest](https://www.localharvest.org/) and [Local Food Marketplace](https://home.localfoodmarketplace.com/).*

---

## How to read this

**The network:** farmers (CSAs, market growers, egg and livestock farms), backyard gardeners and customers (households, chefs, small grocers). Stands, farms, CSAs and restaurants can also buy from gardeners through Restock.

**Platform tags**

- **Web**: the website, on a laptop or a phone browser.
- **App**: the companion iOS and Android app.
- **Both**: available in both with the same account.

Setup-heavy work (CSA setup, imports, reports) is most comfortable on the web. In-the-field work (updating what's available, packing, selling at a stand or market) is built for the app first.

**Source tags**

- **Baseline**: every directory or marketplace has it (LocalHarvest, LFM, Local Line and others). Needed to be taken seriously, not a reason to switch.
- **Competitor: [name]**: a specific competitor does this; we match it or do it better.
- **Vision #N**: comes from our product vision, idea number N.
- **Gap**: research found farmers want it and nobody does it well.

**Offline tags** (rural users often have no signal in the barn or field)

- **Works offline**: fully usable with no connection; changes send when signal returns.
- **Cached**: the last-loaded information stays readable offline; changes need signal.
- **Online only**: needs a connection.

---

## Offline behavior that applies everywhere

1. Everything a farmer or gardener does on a normal day works without a connection in the app: updating availability, recording stand and market sales, packing and pickup lists, and new listings. It all sends when the phone finds signal.
2. The app always shows what's waiting to send ("3 updates will send when you're back online"), so nobody wonders whether something went through.
3. Customers' saved sellers, their orders and their CSA pickup details stay readable offline.
4. Sellers can update availability by plain text message, so a flip phone or a weak signal still works.

---

## Phase I, in three steps

Ordered from easiest basics up. Each step builds on the one before, so the team can ship 1A first and keep going.

### Step 1A: Foundations (accounts, information, discovery)

Everything a visitor needs to find local food and everything a seller needs to show up.

| # | Feature | What it does | Platform | Source | Offline |
|---|---|---|---|---|---|
| 1 | **Sign up and sign in** | Email, phone number with a text code, or Apple/Google sign-in. Self-serve, no sales call. | Both | Baseline. LFM requires a demo before signing up, so self-serve is an edge. | Stays signed in |
| 2 | **Choose your role** | A short "What do you do?" step: I buy food / I grow in my backyard / I run a farm, stand or CSA / I run a restaurant or store. One account can hold more than one role. Sets up the right home screen. | Both | Vision (three-group network) | Online only |
| 3 | **About, How it works, FAQ** | Plain-language pages for each group, plus pricing: free to list and sell, a small fee per sale, Farm Pro later. | Web (linked from app) | Baseline | Cached in app |
| 4 | **"Your data is yours" page** | A plain promise on data ownership and easy export. | Web | Vision (Harvie shut down Dec 31, 2024; farmers distrust platforms) | Cached |
| 5 | **Contact and help** | Contact form and short help articles. | Web | Baseline | Online only |
| 6 | **Set your location** | Use the phone's location or type a town or ZIP. Everything after this is "near you." | Both | Competitor: LocalHarvest ("Local to …" with set location) | Last location remembered |
| 7 | **Search** | Search by product ("eggs," "raw honey"), seller name or town. | Both | Baseline | Saved area cached |
| 8 | **Map and directory** | One map and list of farms, CSAs and CSA pickup spots, farm stands and honor boxes, farmers markets, u-pick and gardeners. Filters for type, product, organic/certified, open now and distance. | Both | Competitor: LocalHarvest (farms, markets, u-pick, stands and CSA categories). Vision #1 adds gardeners and live stock. | Saved area cached, including the map |
| 9 | **Seller profiles** | Farm, stand or gardener page: description, photos, products, hours, pickup spots, how they sell (CSA, stand, market, online), certifications and social links. Gardeners get a lighter profile that shows only their general area until a sale is confirmed. | Both (editing easiest on web) | Competitor: LocalHarvest (description, photo gallery, outlets, products, social links); LFM (certification uploads) | Viewed profiles cached; edits work offline |
| 10 | **"In season now"** | What's in season locally this month, linked to sellers who have it. | Both | Competitor: LocalHarvest ("In Season" links) | Cached |
| 11 | **Favorites and alerts** | Save sellers. Get a weekly "what's fresh near you" email and optional push alerts ("eggs are back at Miller's stand"). | Both (push in app) | Competitor: LocalHarvest ("Keep Me Posted" weekly email) | Favorites readable offline |
| 12 | **Events** | Farm days, u-pick weekends, market days and CSA sign-up deadlines, shown on the seller's profile and in a local list. | Both | Competitor: LocalHarvest (events calendar) | Cached |
| 13 | **Reviews** | Customers who bought something can rate and review the seller. Sellers can reply. Anyone can flag a bad listing or review. | Both | Competitor: LocalHarvest (per-listing reviews). Research lists reviews as a gap among sales platforms. | Online only |
| 14 | **Messages** | Simple buyer-to-seller chat about an order or listing. | Both | Competitor: Farmish (seller chat), Locally Grown (messaging) | Drafts saved offline |

### Step 1B: Selling basics (list, sell, get paid)

The core loop that turns a directory into a marketplace. LocalHarvest stops at listing. LFM sells but has no consumer discovery. Doing both in one place is the opening.

| # | Feature | What it does | Platform | Source | Offline |
|---|---|---|---|---|---|
| 15 | **Product listings** | Add products with photo, unit (each, dozen, pound, bunch), price and quantity. Sell by weight with the final price set at pickup. | Both | Baseline; Competitor: Barn2Door and GrazeCart (sell by weight) | Works offline |
| 16 | **Live availability ("what's fresh today")** | Sellers update today's stock with a few taps: in stock, low, sold out. It shows on the map right away. | App first, also Web | Vision #1 | Works offline |
| 17 | **Say it to list it** | Tap the microphone and say what you have ("peppers, twelve dozen, three dollars a dozen; eggs sold out"). It fills in the listing or availability update for the seller to check and post. Prices default to last week's. | App | Vision #3 | Works offline on phones with built-in offline dictation; otherwise sends when signal returns |
| 18 | **Update by text message** | Sellers text the app's number ("eggs sold out," "tomatoes 20 lb") to update availability. | SMS | Vision (offline section) | Works on any signal that carries a text |
| 19 | **Order ahead for pickup** | Customers order ahead and choose a pickup window at the farm, stand or market. Order confirmation and pickup reminders by email, text or push. | Both | Baseline; Competitor: Homegrown (pickup-day orders), LFM | Customer's orders cached |
| 20 | **One cart across sellers** | Buy from a farm and two gardeners nearby in one checkout. Each seller gets their own order. | Both | Vision #5 | Online only |
| 21 | **Card payments and payouts** | Cards, Apple Pay and Google Pay. Sellers are paid out to their bank. A small fee per sale, no monthly fee. | Both | Baseline; Vision (freemium pricing) | Online only |
| 22 | **Pay at an unattended stand** | A printable QR code for the honor box or stand. Customers scan, see what's there and pay by phone. Ends honor-box losses. | Customers: phone browser, no app needed. Sellers: Both. | Vision #1 | Customer's payment needs signal |
| 23 | **Stand and market sales log** | Record cash, check and card sales at a market or stand on the phone, so the day's totals and stock stay right. | App | Competitor: Barn2Door POS (rated 3.0 on iOS, about 1.9 on Android, reviews say it "failed at the farmers market"). Vision (market sales keep working offline). | Works offline |
| 24 | **Seller order dashboard** | Today's orders, pickup list and what to harvest and pack. View on the phone or print. | Both | Competitor: LFM (harvest, pick and pack lists) | Works offline |
| 25 | **Sales summary** | Simple totals by day, week, product and channel (online, stand, market, CSA, Restock). | Both | Competitor: LFM (exportable reports). Starter version of Vision #7. | Cached |
| 26 | **Export your data** | Download customers, products, orders and sales as spreadsheets at any time. | Web | Vision (trust, data ownership) | Online only |

### Step 1C: What makes [AppName] different

The reasons a farm switches and a gardener joins. Each is scoped down to a version that fits the month.

| # | Feature | What it does | Platform | Source | Offline |
|---|---|---|---|---|---|
| 27 | **Restock: gardeners sell in bulk** | Gardeners post a lot ("20 dozen peppers this week"). Stands, farms, CSAs and restaurants within a chosen distance see it, buy all or part of it at a wholesale price, and pick a pickup time. Gardeners never drive. | Both | Vision #2 (the pepper story) | Posting works offline |
| 28 | **Restock alerts for buyers** | Stands and farms set what they want ("peppers, tomatoes, eggs within 5 miles") and get a text or push when a gardener posts it. | Both | Vision #2 | Online only |
| 29 | **Gardener selling basics** | A short guide by state on what backyard growers can usually sell (raw produce is usually easy; eggs and processed food vary) and when to check with the county. Covers the first launch states, not all 50. | Both | Vision (reality check) | Cached |
| 30 | **CSA shares** | Farms sell share sizes and seasons with pickup spots. Members pay in full or in installments, skip a week, change pickup spot and see weeks remaining. Weekly pickup reminders. Sliding-scale price option. | Both (setup on web) | Competitor: LFM (paid add-on, $99–$199 a month), GrownBy, CSAware. Farmer wish list from CCOF. Sliding scale from LFM customer Corbin Hill. | Pickup list works offline; member details cached |
| 31 | **Gift cards and gift shares** | Customers buy a gift card for a seller or a CSA share as a gift. | Both | Vision #6 | Online only |
| 32 | **Import from a spreadsheet or another platform** | Upload a spreadsheet, or a Square, Shopify, LFM, Local Line or Barn2Door export, and products, prices and customer lists come in. Our team helps by hand at launch for anything that doesn't fit. | Web | Vision #8 | Online only |
| 33 | **Claim your farm** | Draft profiles for farms, CSAs, on-farm markets and farmers markets in launch areas, built from USDA's public local food directories. A farm claims its profile in one click, or pastes its own website or LocalHarvest link to fill it in. We do **not** copy LocalHarvest's listings: its terms forbid it. | Web | Vision #8 (with the LocalHarvest caution) | Online only |

---

## Why this fits in a month

- **1A** is standard account, content, map and profile work.
- **1B** leans on a standard payments provider for cards, payouts and the stand QR code, and on the phone's built-in dictation for "say it to list it."
- **1C** reuses the same listings, cart and payments. Restock is a listing type with a buyer radius and alerts. CSA shares are a subscription product with a pickup list. Import starts as spreadsheet upload with hands-on help.

The cuts that make this realistic are listed below.

## Not in Phase I

Vision ideas that don't fit a one-month build. They stay on the list for later.

- **Texts become orders** (Vision #4): turning free-form texts, voicemail and photos into draft orders. Phase I keeps the simpler "update by text" (#18).
- **SNAP and match dollars at checkout** (Vision #5): each seller needs its own USDA approval and a SNAP payment processor, which takes longer than a month.
- **Member wallet and the larger prepaid programs** (Vision #6): sponsored, employer and prescription shares, community investment, co-op equity and pre-season commitments. Phase I keeps gift cards and gift shares (#31).
- **Card payments with no signal at markets**: Phase I logs offline sales (#23) and takes cards only with signal.
- **Full analytics and Farm Pro** (Vision #7): Phase I has the sales summary (#25).
- **Paperwork** (Vision #9) and **hubs and co-ops** (Vision #10), which the vision already places in its Phase 2.
- Delivery, email marketing, other languages and integrations.

Also left out on purpose, per the farmer feedback in the vision: farmers driving surplus around, shared vans, shared coolers, CSA members delivering for each other, and a knowledge archive. The product never markets itself as "AI"; it says "say what you picked and it's listed."

## Sources

- Our research: [Product vision (v2)](Product%20vision%20-%20the%20farm%20network%20app.md); [Local food marketplace software landscape](Local%20food%20marketplace%20software%20landscape.md); notes in [notes-lfm-landscape](notes-lfm-landscape/) (LFM profile, mobile apps and competitors, gaps and opportunities).
- LocalHarvest: [home page](https://www.localharvest.org/) (location, categories, reviews, events, in-season, store); [Our Services](https://help.localharvest.org/hc/en-us/articles/235712608-Our-Services) (directory, Keep Me Posted email); [Directory benefits](https://help.localharvest.org/hc/en-us/articles/235709988-What-are-the-benefits-of-joining-the-LocalHarvest-Business-Directory) (profile fields, events, social links); [Terms](https://www.localharvest.org/legal.jsp).
- Local Food Marketplace: [home page](https://home.localfoodmarketplace.com/) (features, responsive web only, demo-only sign-up); [Pricing](https://home.localfoodmarketplace.com/pricing/).
- USDA: [Local Food Directories, CSA directory](https://www.ams.usda.gov/local-food-directories/csas).
