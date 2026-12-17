# Master Feature List

This is one consolidated list of every feature the CSA and local-farm network website and app might ever need, including ones we may never build. It pulls together what competitors offer (Local Food Marketplace, Local Line, Barn2Door, GrazeCart, CSAware, GrownBy, Open Food Network, Tend, Farmbrite and a few others), what farmers, hubs and CSA members ask for, what app stores and US law require, and everything already planned in our own Phase I outline, website-only spec and product vision. It covers all three groups in the network: farmers and CSAs, backyard gardeners who sell surplus to farms and stands, and customers (households, chefs and small grocers). Scope is small and family farms only.

The list has **574 features in 38 categories**: 138 at P0, 155 at P1, 180 at P2 and 101 at P3. Each row is one feature that could later be split into sub-tasks, so bundled ideas are split up (for example, Google sign-on, Apple sign-on, passkeys and two-step verification are separate rows). This document says what each feature does for the user, not how to build it.

A few patterns are worth knowing before you read the tables. The features competitors most often put behind paid tiers or add-ons are subscriptions and CSA tools, gift cards, coupons, extra price lists, SNAP, routing, QuickBooks and advanced reports. That makes them good candidates for a generous Farm Pro plan ([Local Line pricing](https://localline.co/pricing-for-farms); [GrazeCart pricing](https://grazecart.com/pricing); [LFM pricing](https://home.localfoodmarketplace.com/pricing/)). Several features no competitor was seen offering are marked "Gap": credit memos, automatic overdue reminders, Schedule F and 1099 exports, Google Business Profile sync, honor-box reconciliation, processor cut sheets and gleaning.

## How to read this list

**Priority**

| Priority     | Meaning                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **P0** | Launch must-have. Already in the Phase I outline or website-only spec, or required for Phase I to launch (app store or legal requirement). |
| **P1** | Soon after launch. Table stakes compared with competitors, or the first things farms will ask for.                                         |
| **P2** | Differentiator or growth feature. Sets us apart or supports Farm Pro and hub plans.                                                        |
| **P3** | Someday or nice-to-have. Niche, costly for its reach, or dependent on scale.                                                               |

**Platform:** **Web** = the website (on a laptop or phone browser). **App** = the iOS and Android app. **Both** = same account, both places. The first release is website-only, so a P0 feature tagged "Both" ships on the web first and in the app when the app arrives. A P0 feature tagged "App" is in the Phase I outline but moved to the app phase by the website-only spec.

**Seen at** (where we saw it, or why it is here)

| Tag                  | Meaning                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| **LFM**        | Local Food Marketplace                                                                                      |
| **LL**         | Local Line                                                                                                  |
| **B2D**        | Barn2Door                                                                                                   |
| **GC**         | GrazeCart                                                                                                   |
| **CSAw**       | CSAware (Small Farm Central)                                                                                |
| **GB**         | GrownBy (including the GrownBy Register POS app)                                                            |
| **OFN**        | Open Food Network                                                                                           |
| **Tend**       | Tend                                                                                                        |
| **FB**         | Farmbrite                                                                                                   |
| **Farmigo**    | Farmigo (revived CSA platform)                                                                              |
| **Harvie**     | Harvie (shut down Dec 31, 2024; listed for its old features)                                                |
| **MW**         | Market Wagon                                                                                                |
| **LH**         | LocalHarvest                                                                                                |
| Other names          | Etsy, Airbnb, Shopify, Square, Faire, Routific, Marketspread, LocallyGrown and similar, written out in full |
| **Requested**  | Farmers, hubs, CSA members, extension services or researchers asked for it                                  |
| **Vision**     | From our product vision                                                                                     |
| **Phase I #N** | Already planned in the Phase I outline (feature number N) or website-only spec (W1 to W3)                   |
| **Required**   | Required by app stores or US law                                                                            |
| **Baseline**   | Every comparable marketplace or app has it                                                                  |
| **Gap**        | Nobody was seen offering it, but research points to a need                                                  |

---

## 1. Accounts and sign-in

| ID     | Feature                                    | Description                                                                                                                                                    | Priority | Platform | Seen at                                           | Status  |
| ------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------- | ------- |
| ACC-01 | Email sign-up with a one-time code         | Sign up or sign in by typing an email and entering a 6-digit code. No sales call or demo needed.                                                               | P0       | Both     | Baseline; Phase I #1 (LFM requires a demo first)  | Partial |
| ACC-02 | Magic link sign-in                         | Sign in by tapping a link sent by email, handy for occasional shoppers and gardeners.                                                                          | P0       | Both     | Baseline; Phase I #1                              |         |
| ACC-03 | User password                              | People who prefer a password can set one instead of using codes or magic links.                                                                                | P0       | Both     | Baseline; Phase I #1                              |         |
| ACC-04 | Google sign-on                             | One-tap sign-in with a Google account.                                                                                                                         | P0       | Both     | Baseline; Phase I #1                              |         |
| ACC-05 | Apple sign-on                              | Sign in with Apple, required once the iPhone app offers Google sign-in. Arrives with the app.                                                                  | P3       | App      | Required (Apple 4.8); Phase I #1                  |         |
| ACC-06 | Phone number sign-in with a text code      | Sign in with a mobile number and a texted code, no email needed. Moved to the app phase.                                                                       | P0       | App      | Phase I #1                                        |         |
| ACC-07 | Choose your role                           | A short "What do you do?" step (buy food, grow in my backyard, run a farm, stand or CSA, run a restaurant or store) that sets up the right home screen.        | P0       | Both     | Vision; Phase I #2                                | Partial |
| ACC-08 | Several roles on one account               | One person can be a buyer, a gardener and a farm owner without separate logins.                                                                                | P0       | Both     | Vision; Phase I #2                                |         |
| ACC-09 | Stay signed in                             | People stay signed in on their own devices, including when offline.                                                                                            | P0       | Both     | Baseline; Phase I #1                              |         |
| ACC-10 | Account recovery                           | Get back into an account after losing access to a password or email.                                                                                           | P0       | Both     | Baseline                                          |         |
| ACC-11 | Bot and spam protection on sign-up         | Blocks fake sign-ups and abuse of text codes without annoying real people.                                                                                     | P0       | Both     | Baseline; Phase I spec                            |         |
| ACC-12 | Delete my account in the app               | A clear, easy-to-find way to fully delete an account and its personal data (not just deactivate it).                                                           | P0       | Both     | Required (Apple, Google Play); Phase I spec       |         |
| ACC-13 | Account deletion web page                  | A public web page where anyone can request account deletion without installing the app. The user should recieve an email and text confirming deletion request. | P0       | Web      | Required (Google Play)                            |         |
| ACC-14 | End Apple sign-in on deletion              | When someone deletes an account they made with Apple sign-in, Apple's link is also removed.                                                                    | P0       | App      | Required (Apple)                                  |         |
| ACC-15 | Linked sign-in methods                     | See and manage which sign-in methods (email, Google, Apple, phone) are attached to the account.                                                                | P0       | Both     | Phase I spec                                      |         |
| ACC-16 | Seller account deletion with open business | Handles open orders, pending payouts, CSA balances and tax records when a seller leaves, and explains what is kept and why.                                    | P1       | Both     | Required (Apple guidance)                         |         |
| ACC-17 | Guest checkout for online orders           | Buy without creating an account.                                                                                                                               | P1       | Both     | LL                                                |         |
| ACC-18 | Claim a guest account later                | A guest buyer can turn their past orders into a full account afterward.                                                                                        | P1       | Both     | Baseline                                          |         |
| ACC-19 | Passkeys                                   | Sign in with a fingerprint or face scan instead of a code or password.                                                                                         | P1       | Both     | Requested (FIDO Alliance data)                    |         |
| ACC-20 | Two-step verification                      | An extra sign-in check, strongly encouraged for sellers who receive payouts.                                                                                   | P1       | Both     | Baseline                                          |         |
| ACC-21 | Re-confirm before sensitive changes        | Asks people to confirm it's them before they change payout bank details or email, or delete the account.                                                       | P1       | Both     | Required (Apple allows it for deletion); Baseline |         |
| ACC-22 | Active devices and "sign out everywhere"   | See where you're signed in and sign out of lost or old devices.                                                                                                | P2       | Both     | Baseline                                          |         |
| ACC-23 | Merge duplicate accounts                   | Combine two accounts someone accidentally created (for example, phone and Google). This feature is only available to internal Admin users.                     | P3       | Both     | Baseline                                          |         |
| ACC-24 | Facebook sign-on                           | Sign in with Facebook, popular with farmers who live on Facebook.                                                                                              | P3       | Both     | Etsy, Airbnb                                      |         |
| ACC-25 | Organization single sign-on                | Hubs, schools or health partners sign in through their own organization's login.                                                                               | P3       | Web      | Shopify Plus                                      |         |

## 2. Profiles and pages

| ID     | Feature                                 | Description                                                                                                                                                                                                                                                                                           | Priority | Platform | Seen at                       | Status |
| ------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------- | ------ |
| PRO-01 | Farm, stand and CSA profile pages       | A public page with the farm's story, photos, products, hours, pickup spots, how they sell and links.                                                                                                                                                                                                  | P0       | Both     | LH, OFN; Phase I #9           |        |
| PRO-02 | Gardener profile                        | A lighter page for backyard growers that shows only their general area until a sale is confirmed. These user are not allowed to sell produce. Their address is never published, only their town. Gardner profiles are essentiall the same as normal consumers, but may be future upgrade oppurtinuty. | P0       | Both     | Vision; Phase I #9            |        |
| PRO-03 | Seller types                            | Different page setups for farms, stands, CSAs, gardeners, markets, and restaurants or stores, each asking only for what fits.                                                                                                                                                                         | P0       | Both     | Phase I spec                  |        |
| PRO-04 | Hours and pickup spots on profile       | Shows when and where to buy, including an "open now" signal.                                                                                                                                                                                                                                          | P0       | Both     | LH; Phase I #9                |        |
| PRO-05 | "How we sell" section                   | Shows whether the seller offers CSA, stand, market, online ordering or Restock.                                                                                                                                                                                                                       | P0       | Both     | LH; Phase I #9                |        |
| PRO-06 | Certifications on profile               | Shows organic and other certifications, with optional document upload.                                                                                                                                                                                                                                | P0       | Both     | LFM; Phase I #9               |        |
| PRO-07 | Social media links                      | Links to the farm's Facebook, Instagram and website.                                                                                                                                                                                                                                                  | P0       | Both     | LH, OFN; Phase I #9           |        |
| PRO-08 | Customer profile                        | A private profile with name, saved pickup spots and favorite sellers.                                                                                                                                                                                                                                 | P0       | Both     | Baseline; Phase I spec        |        |
| PRO-09 | Claim your farm                         | Draft profiles built from USDA's public local food directories that a farm claims with a code. No copying from LocalHarvest.                                                                                                                                                                          | P0       | Web      | Vision; Phase I #33           |        |
| PRO-10 | Fill in a profile from your own website | A farm pastes its own website or LocalHarvest link to prefill its profile.                                                                                                                                                                                                                            | P0       | Web      | Vision; Phase I #33 (stretch) |        |
| PRO-11 | Restaurant and store buyer profile      | A business buyer page that sellers can see (business name, delivery address, what they buy).                                                                                                                                                                                                          | P1       | Both     | LL                            |        |
| PRO-12 | Farm practices                          | Structured fields for practices like no-spray, pasture-raised or regenerative, also usable as search filters.                                                                                                                                                                                         | P1       | Both     | Requested                     |        |
| PRO-13 | Short link for each seller              | A simple web address (for example, ourapp.com/millerfarm) for business cards and posts.                                                                                                                                                                                                               | P1       | Both     | Faire                         |        |
| PRO-14 | Seller vacation mode                    | Hides the shop or pauses sales for a set period with a "back on" date.                                                                                                                                                                                                                                | P1       | Both     | LFM                           |        |
| PRO-15 | Verified badges                         | Badges for verified identity, verified farm, certified organic and SNAP-authorized sellers.                                                                                                                                                                                                           | P2       | Both     | Etsy, Airbnb                  |        |
| PRO-16 | Trust signals                           | Shows "member since," number of sales and response time on profiles.                                                                                                                                                                                                                                  | P2       | Both     | Etsy                          |        |
| PRO-17 | Farm videos                             | Short farm-tour or product videos on profiles and listings.                                                                                                                                                                                                                                           | P2       | Both     | Etsy, Shopify                 |        |
| PRO-18 | Farm news posts                         | Farms post updates ("first strawberries this week") that followers see and can get notified about.                                                                                                                                                                                                    | P2       | Both     | GC, CSAw                      |        |
| PRO-19 | Page builder and themes                 | Drag-and-drop sections (story, CSA signup, FAQ) so a farm can use its page as its main website.                                                                                                                                                                                                       | P2       | Web      | GC, B2D, LL, GB               |        |
| PRO-20 | Custom domain                           | The farm's own web address (millerfarm.com) points to its page and shop.                                                                                                                                                                                                                              | P2       | Web      | LL, GC                        |        |
| PRO-21 | "Buy from us" widget                    | A small shop box a farm can paste into its existing website.                                                                                                                                                                                                                                          | P2       | Web      | Faire                         |        |
| PRO-22 | Hub and co-op pages                     | A hub or co-op page that lists its member farms and links to each.                                                                                                                                                                                                                                    | P2       | Both     | LFM, OFN; Vision #10          |        |
| PRO-23 | Private shops and groups                | A seller can hide a shop or CSA group so only invited people can see it.                                                                                                                                                                                                                              | P3       | Both     | GB                            |        |

## 3. Photos and media

| ID     | Feature                                 | Description                                                                                | Priority | Platform | Seen at                                      | Status |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------------ | -------- | -------- | -------------------------------------------- | ------ |
| IMG-01 | Image uploads                           | Upload photos for profiles, products, Restock lots and certifications.                     | P0       | Both     | Baseline; Phase I #9, #15                    |        |
| IMG-02 | Automatic photo resizing                | Photos shrink before upload so they send quickly on weak rural signal.                     | P0       | Both     | Phase I spec                                 |        |
| IMG-03 | Photo galleries                         | Several photos per profile or product.                                                     | P0       | Both     | LH; Phase I #9                               |        |
| IMG-04 | Remove location from photos             | Strips hidden GPS data from photos so a gardener's home location isn't leaked.             | P1       | Both     | Requested (gardener privacy)                 |        |
| IMG-05 | Crop and rotate                         | Simple editing before posting.                                                             | P1       | Both     | Baseline                                     |        |
| IMG-06 | Reorder photos and pick a cover         | Choose which photo shows first.                                                            | P1       | Both     | Baseline                                     |        |
| IMG-07 | Photo descriptions for screen readers   | Lets sellers add short descriptions so blind and low-vision shoppers know what's pictured. | P1       | Both     | Required (accessibility)                     |        |
| IMG-08 | Photo upload when signal returns        | Photos taken offline upload on their own later.                                            | P1       | App      | Requested                                    |        |
| IMG-09 | Photo to listing draft                  | Snap a photo of produce and get a pre-filled listing draft for the seller to check.        | P2       | App      | GB                                           |        |
| IMG-10 | Photo of a handwritten list to listings | Turns a photo of a handwritten harvest or price list into listing drafts.                  | P3       | App      | Vision #4; Requested (Hmong farmer research) |        |

## 4. User settings and preferences

| ID     | Feature                                 | Description                                                                                      | Priority | Platform | Seen at                            | Status |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------------------ | -------- | -------- | ---------------------------------- | ------ |
| SET-01 | Account settings                        | Change name, email, phone and sign-in details.                                                   | P0       | Both     | Baseline; Phase I spec             |        |
| SET-02 | Verify phone number                     | Add and confirm a mobile number for texts and "update by text."                                  | P0       | Both     | Phase I spec                       |        |
| SET-03 | Notification settings                   | Choose email, text or push for each kind of alert (orders, messages, restock, marketing).        | P0       | Both     | Phase I spec                       |        |
| SET-04 | Location and search radius              | Set home area and how far to search.                                                             | P0       | Both     | LH; Phase I #6                     |        |
| SET-05 | Seller business settings                | Legal name, pickup windows, payout bank and tax details in one place.                            | P0       | Both     | Baseline; Phase I #21              |        |
| SET-06 | Marketing opt-in kept separate          | Order and pickup messages always arrive, while marketing emails and texts need their own opt-in. | P0       | Both     | Required (CAN-SPAM, texting rules) |        |
| SET-07 | Language choice                         | Choose English or Spanish (and more later).                                                      | P1       | Both     | LL                                 |        |
| SET-08 | Time zone                               | Times show correctly for each person.                                                            | P1       | Both     | Baseline                           |        |
| SET-09 | Saved addresses and default pickup spot | Speeds up checkout.                                                                              | P1       | Both     | Baseline                           |        |
| SET-10 | Saved payment methods                   | Manage saved cards and bank accounts.                                                            | P1       | Both     | Baseline                           |        |
| SET-11 | Privacy center                          | One place to download your data, delete your account and turn off tracking.                      | P1       | Both     | Required (state privacy laws)      |        |
| SET-12 | Accessibility preferences               | Respects the phone's text size, reduced motion and high-contrast settings.                       | P1       | Both     | Required (accessibility)           |        |
| SET-13 | Food preferences                        | Organic only, no-spray, allergens and favorite products, used to filter and suggest.             | P2       | Both     | Requested                          |        |
| SET-14 | Quiet hours and daily digest            | Batch non-urgent alerts so farmers in the field aren't pinged all day.                           | P2       | Both     | Requested                          |        |
| SET-15 | Automation switch and usage view        | See roughly how much cloud computing your account used and turn automation off.                  | P2       | Both     | Vision                             |        |

## 5. Discovery and search

| ID     | Feature                                         | Description                                                                                               | Priority | Platform | Seen at                          | Status |
| ------ | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------- | -------- | -------------------------------- | ------ |
| DIS-01 | Set your location                               | Use the phone's location or type a town or ZIP so everything is "near you."                               | P0       | Both     | LH; Phase I #6                   |        |
| DIS-02 | Search                                          | Search by product, seller or town, forgiving of typos and sorted by distance.                             | P0       | Both     | Baseline; Phase I #7             |        |
| DIS-03 | Map and directory                               | One map and list of farms, CSAs and pickup spots, stands and honor boxes, markets, u-pick and gardeners.  | P0       | Both     | LH; Vision #1; Phase I #8        |        |
| DIS-04 | Directory filters                               | Filter by seller type, product, certified, open now and distance.                                         | P0       | Both     | LH; Phase I #8                   |        |
| DIS-05 | Live stock on the map                           | The map shows what's actually available today, updated within seconds.                                    | P0       | Both     | Vision #1; Phase I #16           |        |
| DIS-06 | In season now                                   | What's in season locally this month, linked to sellers who have it.                                       | P0       | Both     | LH; Phase I #10                  |        |
| DIS-07 | Favorites                                       | Save sellers to find them quickly.                                                                        | P0       | Both     | LH; Phase I #11                  |        |
| DIS-08 | Weekly "what's fresh near you" email            | A weekly roundup of what favorite and nearby sellers have.                                                | P0       | Both     | LH; Phase I #11                  |        |
| DIS-09 | Back-in-stock alerts                            | A text or email when a favorite seller marks something back in stock ("eggs are back at Miller's stand"). | P0       | Both     | Vision #1; Phase I #11           |        |
| DIS-10 | Offline map for a saved area                    | Download your county's map so it works with no signal. Moved to the app phase.                            | P0       | App      | Phase I #8                       |        |
| DIS-11 | Share a seller or product                       | Share a link by text or social media with a good preview.                                                 | P1       | Both     | Baseline                         |        |
| DIS-12 | Payment and access filters                      | Filter for sellers that take SNAP, cards, cash or offer delivery.                                         | P1       | Both     | Requested                        |        |
| DIS-13 | Wholesale supplier search for chefs and grocers | Find farms by distance and certification, with a map view, for restaurant and store buying.               | P1       | Both     | LL                               |        |
| DIS-14 | Saved searches with alerts                      | Save a search ("raw honey within 10 miles") and get notified about new matches.                           | P2       | Both     | Etsy                             |        |
| DIS-15 | Popular near you                                | Shows what's selling well in your region this week.                                                       | P2       | Both     | LL                               |        |
| DIS-16 | Seasonal produce calendar                       | A year-round guide to when each crop is in season locally.                                                | P2       | Both     | LH                               |        |
| DIS-17 | Farm-to-farm discovery                          | Farms, stands and hubs find each other as suppliers and wholesale partners.                               | P2       | Both     | LL                               |        |
| DIS-18 | Suggestions for you                             | Quiet suggestions based on past orders and favorites ("you buy eggs weekly, these sellers have them").    | P3       | Both     | Requested (Penn State Extension) |        |
| DIS-19 | Recently viewed                                 | Quickly return to sellers and products you looked at.                                                     | P3       | Both     | Baseline                         |        |

## 6. Storefront and catalog

| ID     | Feature                             | Description                                                                                           | Priority | Platform | Seen at                              | Status |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------ | ------ |
| CAT-01 | Product listings                    | Add products with photo, unit, price and quantity.                                                    | P0       | Both     | Baseline; Phase I #15                |        |
| CAT-02 | Farm units                          | Sell by each, dozen, pound, bunch and other farm units.                                               | P0       | Both     | Baseline; Phase I #15                |        |
| CAT-03 | Sell by weight                      | List by estimated weight and set the final price when the item is weighed at pickup.                  | P0       | Both     | LL, B2D, GC, OFN; Phase I #15        |        |
| CAT-04 | "Today" availability screen         | Sellers update stock in a few taps: in stock, low or sold out.                                        | P0       | Both     | Vision #1; Phase I #16               |        |
| CAT-05 | Say or type it to list it           | Say or type "peppers, twelve dozen, three dollars a dozen" and get a listing draft to check and post. | P0       | Both     | Vision #3; Phase I #17               |        |
| CAT-06 | Last week's prices by default       | New listings start from the price used last time.                                                     | P0       | Both     | Vision #3; Phase I #17               |        |
| CAT-07 | Update availability by text message | Text "eggs sold out" or "tomatoes 20 lb" to the app's number from any phone.                          | P0       | Both     | Vision; Phase I #18                  |        |
| CAT-08 | Product variants                    | Offer sizes or types of one product (pint or quart, small or large eggs).                             | P1       | Both     | LL; Requested (LocallyGrown roadmap) |        |
| CAT-09 | Categories and tags                 | Organize products into categories and tags shoppers can browse.                                       | P1       | Both     | GC                                   |        |
| CAT-10 | Search within a shop                | Search one seller's products.                                                                         | P1       | Both     | GB                                   |        |
| CAT-11 | Product details and storage tips    | Practices, allergens, how to store and how long it keeps.                                             | P1       | Both     | Requested (CSA member surveys)       |        |
| CAT-12 | Bulk edit products                  | Change prices, stock or visibility for many products at once.                                         | P1       | Both     | LL, LFM                              |        |
| CAT-13 | Price lists per customer group      | Different prices for retail, wholesale, CSA members or a specific buyer.                              | P1       | Both     | LFM, LL, B2D, GC, Tend               |        |
| CAT-14 | Order windows and cutoffs           | Set when ordering opens and closes for each pickup or delivery day.                                   | P1       | Both     | LL, OFN, MW                          |        |
| CAT-15 | Preorders                           | Take orders now for a future harvest or product.                                                      | P1       | Both     | GC, LL, OFN                          |        |
| CAT-16 | "Notify me" when sold out           | Shoppers sign up to hear when a sold-out item is back.                                                | P1       | Both     | LL                                   |        |
| CAT-17 | Bundles and kits                    | Sell a set of items together, such as a salad kit or "mix and match any 3."                           | P2       | Both     | Tend, GC, LL                         |        |
| CAT-18 | Volume pricing                      | Lower price per unit at higher quantities.                                                            | P2       | Both     | Requested (LocallyGrown roadmap)     |        |
| CAT-19 | Per-order limits                    | Cap how many of an item one customer can buy.                                                         | P2       | Both     | LL                                   |        |
| CAT-20 | Hidden or unlisted products         | Products only reachable by link or for certain buyers.                                                | P2       | Both     | GB, LL                               |        |
| CAT-21 | Separate shop views per buyer type  | Different storefronts for retail, wholesale, restaurants and CSA from one account.                    | P2       | Both     | LL, LFM                              |        |
| CAT-22 | Recipes on products                 | Recipes linked to products and box contents.                                                          | P2       | Both     | CSAw; Requested (CSA member surveys) |        |
| CAT-23 | Quiet description drafting          | A suggested product description the seller edits before posting, never posted on its own.             | P2       | Both     | LL; Requested (Penn State Extension) |        |
| CAT-24 | Pay-what-you-can product pricing    | Shoppers choose from a sliding price range on individual products.                                    | P3       | Both     | Requested                            |        |

## 7. Ordering and checkout

| ID     | Feature                                 | Description                                                                                                   | Priority | Platform | Seen at                                           | Status |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------- | ------ |
| ORD-01 | Order ahead for pickup                  | Order ahead and choose a pickup window at the farm, stand or market.                                          | P0       | Both     | Baseline; LFM; Phase I #19                        |        |
| ORD-02 | One cart across sellers                 | Buy from a farm and two gardeners in one checkout. Each seller gets their own order.                          | P0       | Both     | Vision #5; Phase I #20                            |        |
| ORD-03 | Order confirmation and pickup reminders | Confirmation and reminders by email or text (and push in the app).                                            | P0       | Both     | Baseline; Phase I #19                             |        |
| ORD-04 | My orders                               | Customers see their current and past orders, readable offline.                                                | P0       | Both     | Baseline; Phase I #19                             |        |
| ORD-05 | Order status                            | Shows when an order is placed, ready and picked up.                                                           | P0       | Both     | Baseline; Phase I spec                            |        |
| ORD-06 | Final weight and price at pickup        | The seller enters the actual weight and the charge adjusts.                                                   | P0       | Both     | LL, Tend; Phase I #15                             |        |
| ORD-07 | Order notes                             | Customers add special requests or instructions.                                                               | P1       | Both     | Baseline                                          |        |
| ORD-08 | Customer changes and cancellations      | Customers edit or cancel orders before the cutoff.                                                            | P1       | Both     | GC                                                |        |
| ORD-09 | Seller order editing                    | Sellers adjust items or quantities after an order is placed.                                                  | P1       | Both     | LL                                                |        |
| ORD-10 | Reorder in one tap                      | Repeat a past order.                                                                                          | P1       | Both     | LL                                                |        |
| ORD-11 | Minimum order amounts                   | Set a minimum order for pickup, delivery or wholesale.                                                        | P1       | Both     | Baseline                                          |        |
| ORD-12 | Promo codes                             | Discount codes for first orders, holidays or loyal customers.                                                 | P1       | Both     | LFM, LL, GC                                       |        |
| ORD-13 | Cutoff reminders                        | Reminds regular customers that ordering closes soon.                                                          | P1       | Both     | GC; Requested                                     |        |
| ORD-14 | Standing and recurring orders           | A repeat order (for example, 10 dozen eggs every Friday) that places itself.                                  | P1       | Both     | LFM, LL, Tend                                     |        |
| ORD-15 | Texts become orders                     | Customers and chefs text the farm ("same as last week, double the kale") and each text becomes a draft order. | P1       | Both     | Vision #4; Requested (GrazeCart on text ordering) |        |
| ORD-16 | Voicemail and photos become orders      | Voicemails and photos of handwritten lists also become draft orders.                                          | P2       | Both     | Vision #4                                         |        |
| ORD-17 | Substitutions                           | The seller swaps an item when something runs short, and the customer is told and charged correctly.           | P2       | Both     | Requested (MSU food hub study)                    |        |
| ORD-18 | Upsells at checkout                     | Suggests add-ons before checkout.                                                                             | P2       | Both     | LFM, GC                                           |        |
| ORD-19 | Abandoned cart reminders                | A friendly nudge when someone leaves items in their cart.                                                     | P2       | Both     | LFM                                               |        |
| ORD-20 | Order approval before charging          | The seller reviews and confirms an order before the card is charged.                                          | P2       | Both     | LL                                                |        |
| ORD-21 | Bulk order changes                      | Change many orders at once (for example, swap spinach in 150 orders).                                         | P2       | Both     | LFM                                               |        |
| ORD-22 | Deposits on preorders                   | Take a deposit now and charge the balance later.                                                              | P2       | Both     | GC                                                |        |
| ORD-23 | Group buying                            | Neighbors or buying clubs pool an order for a bulk price and one drop.                                        | P3       | Both     | GC                                                |        |

## 8. CSA shares and subscriptions

| ID     | Feature                               | Description                                                                           | Priority | Platform | Seen at                                | Status |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------- | -------- | -------- | -------------------------------------- | ------ |
| CSA-01 | CSA share setup                       | Farms offer share sizes and seasons with pickup spots.                                | P0       | Both     | LFM, GB, CSAw; Phase I #30             |        |
| CSA-02 | Pay in full or in installments        | Members choose to pay up front or over time.                                          | P0       | Both     | LFM, Farmigo, Harvie; Phase I #30      |        |
| CSA-03 | Skip a week                           | Members skip a week when they're away.                                                | P0       | Both     | LFM, CSAw, Farmigo, GC; Phase I #30    |        |
| CSA-04 | Change pickup spot                    | Members switch pickup locations themselves.                                           | P0       | Both     | CSAw, Farmigo; Phase I #30             |        |
| CSA-05 | Weeks remaining                       | Members see how many pickups are left.                                                | P0       | Both     | Phase I #30                            |        |
| CSA-06 | Weekly pickup reminders               | A reminder before each pickup.                                                        | P0       | Both     | Phase I #30                            |        |
| CSA-07 | Sliding-scale share pricing           | Members pick a price on a sliding scale.                                              | P0       | Both     | LFM (customer); Phase I #30            |        |
| CSA-08 | Gift a CSA share                      | Buy a share for someone else.                                                         | P0       | Both     | Farmigo; Vision #6; Phase I #31        |        |
| CSA-09 | CSA pickup list                       | Each pickup site's list of members for the week, usable offline.                      | P0       | Both     | Phase I #30                            |        |
| CSA-10 | Member dashboard                      | One page for members to see their next pickup, change deadline, history and payments. | P1       | Both     | GC, LL, CSAw                           |        |
| CSA-11 | Item swaps                            | Members swap items in their box within rules the farm sets.                           | P1       | Both     | LL, Farmigo, LFM                       |        |
| CSA-12 | Add-ons                               | Members add extras like eggs, bread or flowers to their box.                          | P1       | Both     | LL, CSAw, Farmigo, LFM                 |        |
| CSA-13 | "What's in the box" email             | A weekly preview of the box, with recipes and storage tips.                           | P1       | Both     | LFM, Farmigo                           |        |
| CSA-14 | Half shares and every-other-week      | Smaller shares and less frequent pickups to cut waste.                                | P1       | Both     | Farmigo; Requested (PFI member survey) |        |
| CSA-15 | Year-round and ongoing subscriptions  | Subscriptions that keep going instead of ending with a season.                        | P1       | Both     | LFM, Farmigo                           |        |
| CSA-16 | Signup limits and waitlist            | Cap the number of shares and keep a waitlist.                                         | P1       | Both     | Farmigo                                |        |
| CSA-17 | Renewal reminders and one-tap renewal | Reminds members at the end of a season and lets them renew in one tap.                | P1       | Both     | LFM, Farmigo; Requested (CCOF)         |        |
| CSA-18 | Pay per pickup with a minimum         | Members pay each week, with a minimum number of pickups. Fits SNAP users.             | P1       | Both     | GB; Requested (USU Extension)          |        |
| CSA-19 | Longer vacation holds                 | Members pause for several weeks at once.                                              | P1       | Both     | LFM, CSAw, Harvie                      |        |
| CSA-20 | Pickup sign-off sheet                 | Printable or on-screen check-off sheet per site, with a signature line.               | P1       | Both     | Farmigo; Requested (CCOF)              |        |
| CSA-21 | Add members by hand                   | Add people who signed up by phone, at market or on paper.                             | P1       | Web      | Requested (CCOF)                       |        |
| CSA-22 | Subscriptions for single products     | Weekly eggs, milk or bread on a subscription, outside a CSA.                          | P1       | Both     | GC, LL                                 |        |
| CSA-23 | Member likes and dislikes             | Members mark items they love or skip so boxes fit their tastes.                       | P2       | Both     | CSAw, Harvie                           |        |
| CSA-24 | Build-your-own box                    | Members fill their own box from the week's list up to a set value.                    | P2       | Both     | LL, CSAw, LFM                          |        |
| CSA-25 | Customization window                  | A set window before each pickup when members can make changes.                        | P2       | Both     | Harvie                                 |        |
| CSA-26 | Store-credit CSA                      | Members prepay a balance and spend it on whatever they want during the season.        | P2       | Both     | LFM, LL, Farmigo                       |        |
| CSA-27 | Credit for a missed week              | Extends the share or adds credit when a member misses a pickup.                       | P2       | Both     | Requested (CCOF)                       |        |
| CSA-28 | Change share size mid-season          | Members upgrade or downgrade during the season with a fair price adjustment.          | P2       | Both     | Requested                              |        |
| CSA-29 | Member referrals                      | Members get a reward for bringing in new members.                                     | P2       | Both     | CSAw                                   |        |
| CSA-30 | Meat and weighted shares              | Shares billed by actual weight, such as meat shares.                                  | P2       | Both     | LL                                     |        |
| CSA-31 | Subscribe-and-save perks              | A discount or free item for subscribing.                                              | P2       | Both     | GC                                     |        |
| CSA-32 | Drop-site host portal                 | Hosts of pickup sites see their own member list and updates.                          | P2       | Web      | Farmigo                                |        |
| CSA-33 | Private CSA groups                    | A share offered only to a specific group, such as a workplace.                        | P3       | Both     | GB                                     |        |

## 9. Payments

| ID     | Feature                       | Description                                                                                         | Priority | Platform | Seen at                              | Status |
| ------ | ----------------------------- | --------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------ | ------ |
| PAY-01 | Card payments                 | Pay by card at checkout.                                                                            | P0       | Both     | Baseline; Phase I #21                |        |
| PAY-02 | Apple Pay and Google Pay      | One-tap phone payments.                                                                             | P0       | Both     | Baseline; Phase I #21                |        |
| PAY-03 | Seller payout setup           | Sellers verify identity and add a bank account to get paid.                                         | P0       | Both     | Baseline; Phase I #21                |        |
| PAY-04 | Payouts to the bank           | Sellers receive their money automatically after each sale.                                          | P0       | Both     | Baseline; Phase I #21                |        |
| PAY-05 | Refunds                       | Full or partial refunds from the seller's order screen.                                             | P1       | Both     | LL, Farmigo                          |        |
| PAY-06 | Bank payments (ACH)           | Pay by bank transfer, common for wholesale and large CSA payments.                                  | P1       | Both     | LFM, LL, CSAw, GB, Farmigo           |        |
| PAY-07 | Mark paid by cash or check    | Record cash or check payments on online orders.                                                     | P1       | Both     | LL, Farmigo                          |        |
| PAY-08 | Store credit                  | Add credit to a customer's account, refund as credit and use it at checkout.                        | P1       | Both     | LL, B2D, Farmigo                     |        |
| PAY-09 | Saved cards                   | Customers save cards for faster checkout.                                                           | P1       | Both     | Baseline                             |        |
| PAY-10 | Failed payment recovery       | Retries failed installment and subscription charges and emails the customer to update their card.   | P1       | Both     | Farmigo                              |        |
| PAY-11 | Payout balance screen         | Shows pending and available money and when the next payout arrives.                                 | P1       | Both     | Etsy                                 |        |
| PAY-12 | Sales tax on taxable items    | Adds sales tax where it applies, by ZIP or state.                                                   | P1       | Both     | B2D, GB, FB                          |        |
| PAY-13 | Fraud screening               | Catches stolen-card purchases and fake sellers.                                                     | P1       | Both     | B2D                                  |        |
| PAY-14 | Chargeback handling           | Helps sellers respond when a customer disputes a charge with their bank.                            | P1       | Both     | B2D                                  |        |
| PAY-15 | Seller tax forms              | Payment tax forms (1099-K) for sellers who reach the threshold.                                     | P1       | Web      | Required (IRS, via payment provider) |        |
| PAY-16 | Split payment                 | One order paid with a mix of SNAP, card, cash and check.                                            | P2       | Both     | GB                                   |        |
| PAY-17 | Member wallet                 | Members load money once and spend it at their CSA, the farm stand, the market and nearby gardeners. | P2       | Both     | Vision #6                            |        |
| PAY-18 | Deposit then balance          | Take a deposit and charge the rest later, for example once a final weight is known.                 | P2       | Both     | GC                                   |        |
| PAY-19 | Charge many customers at once | Run payments for many orders or invoices in one step.                                               | P2       | Web      | LFM                                  |        |
| PAY-20 | Payout schedule choice        | Sellers choose daily, weekly or monthly payouts.                                                    | P2       | Both     | Baseline                             |        |
| PAY-21 | Instant payouts               | Get paid the same day for a small fee.                                                              | P3       | Both     | Square                               |        |
| PAY-22 | Pay later on CSA shares       | Split a share price into later payments through a pay-later provider.                               | P3       | Both     | Gap                                  |        |

## 10. SNAP/EBT and food access

| ID      | Feature                         | Description                                                                                                          | Priority | Platform | Seen at                                   | Status |
| ------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------- | ------ |
| SNAP-01 | SNAP/EBT online at checkout     | Customers pay with their EBT card for eligible food.                                                                 | P1       | Both     | LFM, CSAw, LL, GB; Vision #5              |        |
| SNAP-02 | SNAP eligibility tags           | Products marked SNAP eligible, SNAP only or not eligible, so checkout splits correctly.                              | P1       | Both     | GB                                        |        |
| SNAP-03 | Mixed cart with SNAP and card   | SNAP pays for eligible items and a card pays for the rest in one checkout.                                           | P1       | Both     | GB; Vision #5                             |        |
| SNAP-04 | No platform fee on SNAP         | SNAP purchases carry no per-sale fee.                                                                                | P1       | Both     | Vision                                    |        |
| SNAP-05 | "Takes SNAP" filter             | Shoppers find sellers who accept SNAP.                                                                               | P1       | Both     | Requested                                 |        |
| SNAP-06 | Match dollars at checkout       | Double Up Food Bucks and similar matches applied automatically.                                                      | P2       | Both     | LFM; Vision #5; Requested (Cornell pilot) |        |
| SNAP-07 | SNAP on CSA shares, paid weekly | SNAP members pay for their share week by week, since EBT can't prepay far ahead.                                     | P2       | Both     | GB; Requested (USU Extension)             |        |
| SNAP-08 | EBT at the stand or market      | Accept EBT cards in person on the seller's phone.                                                                    | P2       | App      | GB                                        |        |
| SNAP-09 | Help applying to accept SNAP    | Step-by-step help with the USDA application and processor setup.                                                     | P2       | Web      | Vision #9; Requested                      |        |
| SNAP-10 | Match program reports           | Reports of SNAP and match dollars for the funding programs that require them.                                        | P2       | Web      | Requested (UW-Madison Extension)          |        |
| SNAP-11 | Sponsored shares                | Donors, churches or businesses prepay shares for families who can't afford them.                                     | P2       | Both     | Vision #6                                 |        |
| SNAP-12 | Produce prescriptions           | Clinics and health plans prepay produce for patients.                                                                | P3       | Both     | Vision #6                                 |        |
| SNAP-13 | Employer shares                 | Companies buy CSA shares for employees as a benefit.                                                                 | P3       | Both     | Vision #6                                 |        |
| SNAP-14 | WIC and farmers market coupons  | Accept WIC and Farmers Market Nutrition Program benefits. This includes state programs (e.g., Maryland Market Money) | P3       | Both     | Gap                                       |        |

## 11. Inventory

| ID     | Feature                             | Description                                                                | Priority | Platform | Seen at                                | Status |
| ------ | ----------------------------------- | -------------------------------------------------------------------------- | -------- | -------- | -------------------------------------- | ------ |
| INV-01 | Stock that updates itself           | Stock goes down as orders, stand sales and market sales come in.           | P0       | Both     | Baseline; Phase I #16, #23             |        |
| INV-02 | One stock count across all channels | Online, stand, market, CSA and Restock all draw from the same count.       | P0       | Both     | LL, B2D, GC, Tend; Phase I #23         |        |
| INV-03 | Low-stock alerts                    | A heads-up when an item is running low.                                    | P1       | Both     | LL                                     |        |
| INV-04 | Inventory report                    | What's on hand, what sold and what's left.                                 | P1       | Both     | LL                                     |        |
| INV-05 | Bulk stock update                   | Update many items at once from a list or spreadsheet.                      | P1       | Both     | LL                                     |        |
| INV-06 | Harvest to order                    | Stock is set after orders close, so farms pick only what sold.             | P1       | Both     | LFM                                    |        |
| INV-07 | No overselling after offline sales  | Catches and sorts out sales made offline that went over the stock on hand. | P1       | App      | Requested                              |        |
| INV-08 | Waste and shrink tracking           | Record what spoiled or went unsold.                                        | P2       | Both     | LFM; Vision #7                         |        |
| INV-09 | Barcode scanning                    | Scan items to update stock or ring up sales.                               | P2       | App      | LL, GC, GB                             |        |
| INV-10 | Barcode and weight labels           | Print labels with barcode, weight and price.                               | P2       | Both     | LL, GC                                 |        |
| INV-11 | Lot tracking                        | Tag stock with a lot or harvest batch.                                     | P2       | Both     | LFM, FB, Tend                          |        |
| INV-12 | Storage locations                   | Track where stock sits (walk-in cooler, barn, bin).                        | P3       | Both     | LFM, Tend                              |        |
| INV-13 | Shelf-life tracking                 | Track how old stock is and flag what to sell first.                        | P3       | Both     | Requested (MSU food hub study)         |        |
| INV-14 | Case breaks                         | Sell a full case or single units from the same stock.                      | P3       | Both     | LFM                                    |        |
| INV-15 | Scale connection                    | A connected scale fills in weights automatically.                          | P3       | App      | GC, Square                             |        |
| INV-16 | Stock forecasting                   | Estimates how much of each item will be needed.                            | P3       | Both     | Tend; Requested (LocallyGrown roadmap) |        |

## 12. Fulfillment and pickup

| ID     | Feature                       | Description                                                            | Priority | Platform | Seen at                               | Status |
| ------ | ----------------------------- | ---------------------------------------------------------------------- | -------- | -------- | ------------------------------------- | ------ |
| FUL-01 | Pickup windows per place      | Set pickup days and times at each farm, stand, market or drop site.    | P0       | Both     | Baseline; Phase I #19                 |        |
| FUL-02 | Multiple pickup spots         | One seller offers several pickup places.                               | P0       | Both     | Farmigo, LL; Phase I #9               |        |
| FUL-03 | Harvest and pack list         | What to harvest and how to pack each order, on the phone or printed.   | P0       | Both     | LFM, LL, B2D, CSAw, Tend; Phase I #24 |        |
| FUL-04 | Day-of pickup list            | Who is picking up what today.                                          | P0       | Both     | LFM; Phase I #24                      |        |
| FUL-05 | Mark ready and picked up      | Sellers mark orders ready and picked up, and the customer is told.     | P0       | Both     | Baseline; Phase I spec                |        |
| FUL-06 | Packing labels                | Print labels with the customer's name and order for each bag or box.   | P1       | Both     | LFM, LL, B2D, CSAw                    |        |
| FUL-07 | Totals across all sites       | One pack sheet that adds up totals across every pickup site.           | P1       | Both     | Requested (CCOF)                      |        |
| FUL-08 | Closed dates                  | Block out holidays and days off so nobody orders for them.             | P1       | Both     | Baseline                              |        |
| FUL-09 | Lead times                    | Require orders a set time before pickup.                               | P1       | Both     | LL                                    |        |
| FUL-10 | Drop sites                    | Pickup spots at partner locations such as churches, offices or stores. | P1       | Both     | Farmigo, CSAw                         |        |
| FUL-11 | Order batches                 | Group orders into batches for packing.                                 | P2       | Both     | Tend                                  |        |
| FUL-12 | Shared packing runs           | Several team members work the same pack list at once.                  | P2       | Both     | LL                                    |        |
| FUL-13 | Pickup check-in               | Customers check in by name or QR so staff find their order fast.       | P2       | Both     | Requested                             |        |
| FUL-14 | Missed pickup handling        | Rules for no-shows: hold, donate, credit or charge.                    | P2       | Both     | Requested (USU Extension)             |        |
| FUL-15 | Pickup capacity               | Limit how many orders each pickup window takes.                        | P2       | Both     | Square                                |        |
| FUL-16 | Pickup calendar feed          | Pickups show up in Google, Apple or Outlook calendars.                 | P2       | Both     | Requested                             |        |
| FUL-17 | Shipping zones and flat rates | Ship shelf-stable goods with flat rates by state or zone.              | P2       | Both     | GB                                    |        |
| FUL-18 | Parcel shipping with labels   | Live carrier rates and shipping labels for mail-order products.        | P3       | Web      | CSAw, GC                              |        |

## 13. Delivery and routing

| ID     | Feature                        | Description                                                                             | Priority | Platform | Seen at                                           | Status |
| ------ | ------------------------------ | --------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------- | ------ |
| DEL-01 | Delivery zones and fees        | Set where the farm delivers (by ZIP or distance) and what it costs.                     | P1       | Both     | LL, GC                                            |        |
| DEL-02 | Delivery days and time windows | Customers pick a delivery day and window.                                               | P1       | Both     | LL, Tend                                          |        |
| DEL-03 | Delivery minimums              | A minimum order for delivery.                                                           | P1       | Both     | Baseline                                          |        |
| DEL-04 | Address check                  | Confirms delivery addresses fall inside a zone and are valid.                           | P2       | Both     | LFM                                               |        |
| DEL-05 | Saved delivery instructions    | Gate codes and "leave on the porch" notes carried to each delivery.                     | P2       | Both     | LFM                                               |        |
| DEL-06 | Delivery route map             | Shows all of a day's stops on a map.                                                    | P2       | Both     | Routific; Requested (MSU food hub study)          |        |
| DEL-07 | Route optimization             | Puts stops in the fastest order.                                                        | P2       | Both     | LFM, B2D, CSAw, Farmigo (via Routific and others) |        |
| DEL-08 | Route export                   | Send the day's stops to Routific or Road Warrior.                                       | P2       | Web      | LL                                                |        |
| DEL-09 | Driver stop list               | A phone screen for the driver with stops, directions and order details, usable offline. | P2       | App      | GC, Routific                                      |        |
| DEL-10 | Proof of delivery              | The driver takes a photo or signature at each stop.                                     | P2       | App      | LFM, Routific                                     |        |
| DEL-11 | Delivery status updates        | Customers are told when their order is out and when it's delivered.                     | P2       | Both     | LFM                                               |        |
| DEL-12 | Live arrival time              | Customers get an estimated arrival time and live tracking.                              | P3       | Both     | Routific                                          |        |
| DEL-13 | Delivery paperwork             | Delivery sheets and bills of lading for wholesale drops.                                | P3       | Web      | LFM                                               |        |
| DEL-14 | Sales by route                 | Revenue and order counts for each route.                                                | P3       | Web      | LFM                                               |        |
| DEL-15 | Book outside delivery          | Hand deliveries to a third-party or refrigerated delivery service.                      | P3       | Web      | B2D, CSAw, MW                                     |        |
| DEL-16 | Cold-chain notes               | Flag stops or items that need refrigeration.                                            | P3       | Both     | Routific                                          |        |

## 14. Wholesale, restaurants and stores

| ID     | Feature                       | Description                                                                                    | Priority | Platform | Seen at                                   | Status |
| ------ | ----------------------------- | ---------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------- | ------ |
| WHS-01 | Wholesale price list          | Private prices for approved business buyers.                                                   | P1       | Both     | LL, Tend, LFM                             |        |
| WHS-02 | Approve wholesale buyers      | Business buyers apply and the farm approves them.                                              | P1       | Both     | LL                                        |        |
| WHS-03 | Payment terms                 | Approved buyers pay later on terms such as Net 15 or Net 30.                                   | P1       | Both     | LL, Tend                                  |        |
| WHS-04 | Availability sheets           | Send buyers this week's availability and prices on a schedule, with a link to order.           | P1       | Both     | Tend, FarmersWeb                          |        |
| WHS-05 | Quick order form for chefs    | A fast one-page order form with last week's quantities filled in.                              | P1       | Both     | Cropolis, LL                              |        |
| WHS-06 | Purchase orders               | Buyers attach their purchase order number, or the farm sends one.                              | P2       | Both     | Tend, LFM                                 |        |
| WHS-07 | Several buyers on one account | Several staff at a restaurant or store order on the same account.                              | P2       | Both     | LFM                                       |        |
| WHS-08 | Receiving check               | Buyers confirm what arrived and adjust for shorts, and finance is told.                        | P2       | Both     | LL                                        |        |
| WHS-09 | Pre-season commitments        | Chefs, schools and grocers commit to buy before planting, so farms plant against known demand. | P2       | Both     | Vision #6; Requested (MSU food hub study) |        |
| WHS-10 | Parent and branch accounts    | One business with several locations, each with its own orders, billed together.                | P3       | Both     | LFM                                       |        |
| WHS-11 | Preferred suppliers           | Buyers rank favorite farms for each product.                                                   | P3       | Both     | LL                                        |        |
| WHS-12 | Grocery register sync         | Sends invoices, items and prices to a grocer's checkout system.                                | P3       | Web      | LL                                        |        |
| WHS-13 | Distributor sales channels    | List products on large distributor marketplaces.                                               | P3       | Web      | LL                                        |        |
| WHS-14 | School and institution bids   | Help responding to school and institution bids, with local-sourcing reports.                   | P3       | Web      | Gap; Requested (hub research)             |        |

## 15. Food hubs and multi-vendor

| ID     | Feature                              | Description                                                                         | Priority | Platform | Seen at                                  | Status |
| ------ | ------------------------------------ | ----------------------------------------------------------------------------------- | -------- | -------- | ---------------------------------------- | ------ |
| HUB-01 | Hub and co-op section                | A hub or co-op runs its own branded section, selling from many farms and gardeners. | P2       | Both     | LFM, LL, OFN; Vision #10                 |        |
| HUB-02 | Producer portal                      | Member farms manage their own products and see their orders in the hub.             | P2       | Both     | LFM, LL                                  |        |
| HUB-03 | Producers set their own availability | Each producer updates what they can supply this week.                               | P2       | Both     | LFM                                      |        |
| HUB-04 | Hub markup                           | The hub sets its margin on top of each producer's price.                            | P2       | Web      | LL                                       |        |
| HUB-05 | Combined orders by producer          | Rolls customer orders up into one order per producer.                               | P2       | Web      | LL                                       |        |
| HUB-06 | Producer payouts                     | Calculates and pays each producer's share in one step.                              | P2       | Web      | LL, LFM                                  |        |
| HUB-07 | "Pay your suppliers" report          | What each producer is owed, by order and order cycle.                               | P2       | Web      | OFN                                      |        |
| HUB-08 | Order cycles                         | Hubs run weekly ordering cycles with set open and close times.                      | P2       | Both     | OFN, MW                                  |        |
| HUB-09 | Producer vacation mode               | Pause one producer, or a whole market, without touching others.                     | P2       | Web      | LFM                                      |        |
| HUB-10 | Purchase orders to producers         | The hub sends producers purchase orders and checks in what arrives.                 | P2       | Web      | LFM                                      |        |
| HUB-11 | Automatic producer bills             | Bills to pay producers are created from pick lists and purchase orders.             | P3       | Web      | LFM                                      |        |
| HUB-12 | One producer, many hubs              | A farm that sells through several hubs sees all of them in one dashboard.           | P3       | Both     | LFM                                      |        |
| HUB-13 | Hub-to-hub network                   | Hubs share products and availability with each other.                               | P3       | Web      | LFM, OFN; Requested (MSU food hub study) |        |
| HUB-14 | Consignment                          | Stands or stores sell a farm's goods and settle up later.                           | P3       | Both     | Gap                                      |        |
| HUB-15 | Several sites for one business       | Manage multiple farms, stands or warehouses under one account.                      | P3       | Web      | Tend                                     |        |

## 16. Gardener network (Restock)

| ID     | Feature                          | Description                                                                                               | Priority | Platform | Seen at                | Status |
| ------ | -------------------------------- | --------------------------------------------------------------------------------------------------------- | -------- | -------- | ---------------------- | ------ |
| GRD-01 | Post a Restock lot               | Gardeners post bulk surplus ("20 dozen peppers this week") at a wholesale price.                          | P0       | Both     | Vision #2; Phase I #27 |        |
| GRD-02 | Buy all or part of a lot         | Stands, farms, CSAs and restaurants buy the whole lot or part of it.                                      | P0       | Both     | Vision #2; Phase I #27 |        |
| GRD-03 | Pick a pickup time               | The buyer chooses when to collect, so the gardener never drives.                                          | P0       | Both     | Vision #2; Phase I #27 |        |
| GRD-04 | Restock buyer radius             | Buyers choose how far they'll travel to collect.                                                          | P0       | Both     | Vision #2; Phase I #27 |        |
| GRD-05 | Restock wants and alerts         | Buyers save what they want ("peppers, tomatoes within 5 miles") and get a text or email when it's posted. | P0       | Both     | Vision #2; Phase I #28 |        |
| GRD-06 | Gardener selling guide           | Short state guides on what backyard growers can usually sell and when to check with the county.           | P0       | Both     | Vision; Phase I #29    |        |
| GRD-07 | Address shown only after payment | A gardener's exact pickup address appears only on paid orders.                                            | P0       | Both     | Vision; Phase I spec   |        |
| GRD-08 | Gardener earnings view           | A simple view of what sold and what was earned this season.                                               | P1       | Both     | Vision #7              |        |
| GRD-09 | More states in the selling guide | Expand the selling guide beyond the launch states.                                                        | P1       | Both     | Vision                 |        |
| GRD-10 | Weekly Restock lots              | A gardener posts the same lot every week automatically during the season.                                 | P2       | Both     | Vision #2              |        |
| GRD-11 | Standing offers from buyers      | A stand offers to buy all of a gardener's peppers every week at a set price.                              | P2       | Both     | Vision #2              |        |
| GRD-12 | Lot price guidance               | Suggests a fair wholesale price from recent local sales.                                                  | P2       | Both     | Vision #7              |        |
| GRD-13 | Gardener reliability rating      | Shows how often a gardener's lots were ready as described.                                                | P2       | Both     | Requested              |        |
| GRD-14 | Gardener tips                    | Plain tips like "your peppers sell out by noon on Saturdays; you could charge more."                      | P2       | Both     | Vision #7              |        |

## 17. Farm stands and market sales

| ID     | Feature                             | Description                                                                                                       | Priority | Platform | Seen at                                         | Status |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------------- | ------ |
| POS-01 | Stand QR code                       | A printable QR sign for an honor box or stand. Customers scan, see what's there and pay by phone with no account. | P0       | Both     | Vision #1; Phase I #22                          |        |
| POS-02 | Pay for specific items at the stand | QR payments record what was bought, not just the amount.                                                          | P0       | Both     | Vision #1; Requested (Homegrown on honor boxes) |        |
| POS-03 | Stand and market sales log          | Record cash, check and card sales on the phone, offline, so totals and stock stay right.                          | P0       | Both     | B2D; Phase I #23                                |        |
| POS-04 | Several stands and booths           | Each stand or market booth has its own stock and totals.                                                          | P1       | Both     | GB, Square                                      |        |
| POS-05 | Receipts                            | Send receipts by text or email.                                                                                   | P1       | Both     | Baseline                                        |        |
| POS-06 | End-of-day summary                  | Day's sales by payment type, plus a cash count.                                                                   | P1       | Both     | Baseline                                        |        |
| POS-07 | Tap to Pay on the phone             | Take contactless card payments on the seller's phone, no reader needed.                                           | P1       | App      | GB, Marketspread                                |        |
| POS-08 | Honor box check                     | Compares stock taken with payments received to spot losses.                                                       | P2       | Both     | Gap; Requested (Homegrown)                      |        |
| POS-09 | Cards with no signal                | Accept cards offline and process them when signal returns.                                                        | P2       | App      | Square                                          |        |
| POS-10 | Card readers                        | Use Bluetooth card readers at markets.                                                                            | P2       | App      | GB                                              |        |
| POS-11 | Self-checkout kiosk                 | A tablet at a farm store where customers ring themselves up.                                                      | P2       | App      | GB                                              |        |
| POS-12 | Square sync                         | Two-way sync with Square for farms that already use it.                                                           | P2       | Web      | LL, LFM, Tend                                   |        |
| POS-13 | Cash drawer and scanner             | Connect a cash drawer and barcode scanner at a farm store.                                                        | P3       | App      | GB                                              |        |
| POS-14 | Scale at the register               | A connected scale prices by-weight items at the counter.                                                          | P3       | App      | GC, Square                                      |        |

## 18. Farmers market management

| ID     | Feature                              | Description                                                                       | Priority | Platform | Seen at                                                      | Status |
| ------ | ------------------------------------ | --------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------------ | ------ |
| MKT-01 | Market pages with vendor lists       | A market's page shows which vendors attend and what they bring this week.         | P1       | Both     | LH                                                           |        |
| MKT-02 | Vendor applications                  | Vendors apply to a market online and the manager approves, waitlists or declines. | P3       | Web      | Marketspread                                                 |        |
| MKT-03 | Booth map                            | A to-scale map for assigning booths.                                              | P3       | Web      | Marketspread                                                 |        |
| MKT-04 | Market fees                          | Flat, daily, percent-of-sales or sliding-scale vendor fees.                       | P3       | Web      | Marketspread                                                 |        |
| MKT-05 | Market tokens and SNAP reimbursement | Tracks token and SNAP sales and reimburses vendors automatically.                 | P3       | Web      | Marketspread; Requested (Case Western, UW-Madison Extension) |        |
| MKT-06 | Vendor documents                     | Tracks vendor certifications, insurance and permits, with expiry reminders.       | P3       | Web      | Marketspread                                                 |        |
| MKT-07 | Vendor check-in                      | Vendors check in on market day from their phones.                                 | P3       | App      | Marketspread                                                 |        |

## 19. Invoicing and accounts receivable

| ID      | Feature                         | Description                                                     | Priority | Platform | Seen at                              | Status |
| ------- | ------------------------------- | --------------------------------------------------------------- | -------- | -------- | ------------------------------------ | ------ |
| INVC-01 | Invoice from an order           | Turn an order into an invoice in one tap.                       | P1       | Both     | LL, Tend, FB                         |        |
| INVC-02 | Invoice matches what was packed | Invoices adjust to actual packed weights and quantities.        | P1       | Both     | LL, Tend                             |        |
| INVC-03 | Send invoice with a pay link    | Email or text an invoice the customer can pay online.           | P1       | Both     | Baseline                             |        |
| INVC-04 | Payment terms per customer      | Set due dates per customer or group.                            | P1       | Web      | LL, Tend                             |        |
| INVC-05 | Record payments on invoices     | Mark invoices paid by check, cash or bank transfer.             | P1       | Both     | LL, LFM                              |        |
| INVC-06 | Accounts receivable aging       | See who owes what and how overdue it is.                        | P1       | Web      | LFM                                  |        |
| INVC-07 | Customer statements             | A monthly statement of invoices and payments for each customer. | P2       | Web      | LFM; Requested (Cornell Small Farms) |        |
| INVC-08 | Send many invoices at once      | Send all of a week's invoices in one step.                      | P2       | Web      | LFM                                  |        |
| INVC-09 | Partial payments                | Apply a payment across one or more invoices.                    | P2       | Web      | FB                                   |        |
| INVC-10 | Overdue reminders               | Automatic, polite reminders for overdue invoices.               | P2       | Both     | Gap; Requested (MSU food hub study)  |        |
| INVC-11 | Credit notes                    | Formal credits for shorts, substitutions or damaged goods.      | P2       | Web      | LFM (item credits); Gap              |        |
| INVC-12 | Standalone invoices             | Invoice for something not ordered through the shop.             | P2       | Both     | Square                               |        |
| INVC-13 | Branded invoices                | Farm logo, custom notes and fields on invoices.                 | P2       | Web      | LFM                                  |        |
| INVC-14 | Customer invoice page           | Buyers see and pay all their open invoices in one place.        | P2       | Both     | Baseline                             |        |
| INVC-15 | Monthly billing                 | Bill business buyers once a month for all deliveries.           | P3       | Web      | Gap                                  |        |
| INVC-16 | Late fees                       | Optional late fees on overdue invoices.                         | P3       | Web      | Gap                                  |        |
| INVC-17 | Credit limits                   | Cap how much a business buyer can owe.                          | P3       | Web      | Gap                                  |        |

## 20. Accounting and tax integrations

| ID     | Feature                       | Description                                                                                           | Priority | Platform | Seen at                             | Status |
| ------ | ----------------------------- | ----------------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------- | ------ |
| ACT-01 | QuickBooks Online connection  | Sends sales, fees and payouts to QuickBooks Online.                                                   | P1       | Web      | LFM, B2D, LL (via Zapier)           |        |
| ACT-02 | Export for your accountant    | A clean spreadsheet of sales, fees, refunds and payouts.                                              | P1       | Web      | Farmigo                             |        |
| ACT-03 | Payout and fee reconciliation | Matches each bank payout to the orders and fees behind it.                                            | P1       | Web      | B2D                                 |        |
| ACT-04 | Detailed QuickBooks sync      | Sends each invoice, customer and payment (not just monthly totals) so QuickBooks shows who owes what. | P2       | Web      | Gap (B2D syncs monthly totals only) |        |
| ACT-05 | Xero connection               | Sends sales and payouts to Xero.                                                                      | P2       | Web      | OFN                                 |        |
| ACT-06 | Schedule F summary            | A year-end summary sorted into farm tax (Schedule F) categories.                                      | P2       | Web      | Gap; Vision #9                      |        |
| ACT-07 | 1099s for producers           | Year-end 1099 forms for hubs paying many producers.                                                   | P2       | Web      | Gap                                 |        |
| ACT-08 | Sales tax report              | Tax collected by jurisdiction for filing.                                                             | P2       | Web      | FB, B2D                             |        |
| ACT-09 | TurboTax export               | Year-end figures in a format TurboTax can import.                                                     | P3       | Web      | Requested; Gap                      |        |
| ACT-10 | Wave connection               | Sends sales and payouts to Wave.                                                                      | P3       | Web      | Gap                                 |        |
| ACT-11 | FreshBooks connection         | Sends sales and payouts to FreshBooks.                                                                | P3       | Web      | Gap                                 |        |
| ACT-12 | Sales tax service             | Connect a service like TaxJar or Avalara for complex tax rules.                                       | P3       | Web      | B2D (advanced tax)                  |        |
| ACT-13 | Expense tracking              | Log farm expenses and snap receipts.                                                                  | P3       | Both     | FB                                  |        |
| ACT-14 | Built-in farm books           | Simple bookkeeping with bank feeds for farms without an accounting tool.                              | P3       | Web      | FB                                  |        |
| ACT-15 | Payroll connection            | Send crew hours to a payroll service.                                                                 | P3       | Web      | FB (time tracking)                  |        |

## 21. Marketing and CRM

| ID     | Feature                           | Description                                                                             | Priority | Platform | Seen at                              | Status |
| ------ | --------------------------------- | --------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------ | ------ |
| CRM-01 | Customer list                     | Every customer with contact details, order history and notes.                           | P1       | Web      | LL, Tend                             |        |
| CRM-02 | Customer groups and tags          | Group customers (CSA members, chefs, market regulars) for pricing and messages.         | P1       | Web      | LL                                   |        |
| CRM-03 | Email newsletters                 | Send newsletters to followers and customers.                                            | P1       | Web      | LL, LFM, CSAw, Farmigo, B2D          |        |
| CRM-04 | Mailchimp integration             | Sync customers and tags to Mailchimp.                                                   | P1       | Web      | LFM, LL, GC                          |        |
| CRM-05 | Printable signs and flyers        | Market signs, flyers and stickers with the farm's QR code.                              | P1       | Web      | Faire                                |        |
| CRM-06 | Import a mailing list             | Bring in an existing email list, keeping consent.                                       | P1       | Web      | Baseline                             |        |
| CRM-07 | Email stats                       | See opens, clicks and bounces.                                                          | P2       | Web      | LL                                   |        |
| CRM-08 | Text message marketing            | Opt-in text blasts for sales and new harvests.                                          | P2       | Both     | LFM, CSAw, GC                        |        |
| CRM-09 | Automatic emails                  | Welcome, win-back and renewal emails that send on their own.                            | P2       | Web      | GC, B2D                              |        |
| CRM-10 | Interest list signup              | Collect emails from people who want to hear when the CSA opens.                         | P2       | Both     | GC                                   |        |
| CRM-11 | Post new listings to social media | Share new products to Facebook and Instagram in one tap.                                | P2       | Both     | Shopify, Square                      |        |
| CRM-12 | Google Business Profile sync      | Keeps the farm's Google listing's hours, products and "order online" link up to date.   | P2       | Web      | Gap                                  |        |
| CRM-13 | Ad tracking with consent          | Google Analytics and Meta pixel for farms that run ads.                                 | P2       | Web      | GC                                   |        |
| CRM-14 | Quiet newsletter drafts           | A suggested newsletter draft from this week's listings for the farmer to edit and send. | P2       | Web      | LL; Requested (Penn State Extension) |        |
| CRM-15 | Google Shopping listings          | Show products in Google's free shopping results.                                        | P3       | Web      | Shopify, Square                      |        |
| CRM-16 | Facebook and Instagram shop       | Sync the catalog to Meta shops, where allowed (Meta bans animal product sales).         | P3       | Web      | Shopify                              |        |
| CRM-17 | Other email tools                 | Sync with Klaviyo or Constant Contact.                                                  | P3       | Web      | Shopify                              |        |
| CRM-18 | CRM sync                          | Sync customers to HubSpot or Salesforce.                                                | P3       | Web      | Gap                                  |        |
| CRM-19 | Personalized emails               | Emails based on what each customer usually buys.                                        | P3       | Web      | Requested (Penn State Extension)     |        |

## 22. Gift cards, loyalty and referrals

| ID     | Feature                          | Description                                                                 | Priority | Platform | Seen at                                      | Status |
| ------ | -------------------------------- | --------------------------------------------------------------------------- | -------- | -------- | -------------------------------------------- | ------ |
| GFT-01 | Seller gift cards                | Customers buy a gift card for one seller.                                   | P0       | Both     | LFM, GC; Vision #6; Phase I #31 (stretch)    |        |
| GFT-02 | Gift card balance and redemption | Check a balance and spend it online, at the stand or at market.             | P1       | Both     | LFM, GC                                      |        |
| GFT-03 | Printable gift certificate       | A nice printable or emailable certificate for gifting.                      | P1       | Web      | LFM                                          |        |
| GFT-04 | No fee on customers you bring    | Customers a farm brings in itself pay no platform fee on that farm's sales. | P1       | Both     | Faire                                        |        |
| GFT-05 | Network-wide gift cards          | One gift card spendable at any seller in the network.                       | P2       | Both     | Vision #6                                    |        |
| GFT-06 | Loyalty punch card               | Rewards repeat buyers, per farm or across the network.                      | P2       | Both     | GC, Square; Requested (LocallyGrown roadmap) |        |
| GFT-07 | Customer referrals               | Give $5, get $5 for inviting friends.                                       | P2       | Both     | Instacart, DoorDash                          |        |
| GFT-08 | Seller referrals                 | Credit for farms and gardeners who bring in other sellers.                  | P2       | Both     | Airbnb                                       |        |

## 23. Communications and notifications

| ID     | Feature                           | Description                                                                       | Priority | Platform | Seen at                              | Status |
| ------ | --------------------------------- | --------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------ | ------ |
| COM-01 | Buyer-seller messages             | Simple chat about an order or listing.                                            | P0       | Both     | Farmish, LocallyGrown; Phase I #14   |        |
| COM-02 | New message alerts                | Email or text nudges when a message arrives.                                      | P0       | Both     | Phase I #14                          |        |
| COM-03 | New order alerts for sellers      | Sellers hear right away about new orders and Restock claims.                      | P0       | Both     | Baseline; Phase I #19                |        |
| COM-04 | Push notifications                | App alerts for orders, messages, pickups and restocks. Moved to the app phase.    | P0       | App      | Phase I #11, #19, #28                |        |
| COM-05 | Text opt-out handling             | STOP and HELP replies work on every text the app sends.                           | P0       | Both     | Required (carrier and texting rules) |        |
| COM-06 | Draft messages offline            | Message drafts are saved and send when signal returns.                            | P0       | App      | Phase I #14                          |        |
| COM-07 | Browser notifications             | Website alerts for people who don't use the app.                                  | P1       | Web      | Phase I #11 (stretch)                |        |
| COM-08 | Notification inbox                | One place in the app to see recent alerts.                                        | P1       | Both     | Baseline                             |        |
| COM-09 | Photos in messages                | Send a photo in a chat ("is this the right cut?").                                | P1       | Both     | Baseline                             |        |
| COM-10 | Announcements to members          | Message all CSA members, or one pickup site, about changes like a weather delay.  | P1       | Both     | Farmigo, CSAw                        |        |
| COM-11 | Saved replies                     | Reusable answers for common questions.                                            | P2       | Both     | Etsy                                 |        |
| COM-12 | Bulk delay notices                | Tell everyone affected when an order or processor date slips.                     | P2       | Web      | GC                                   |        |
| COM-13 | Customizable notification wording | Sellers edit the wording of their order and pickup messages.                      | P2       | Web      | LFM                                  |        |
| COM-14 | Text conversations with customers | Customers text the farm's number and replies stay in one thread.                  | P2       | Both     | Vision #4                            |        |
| COM-15 | Masked phone numbers              | Calls and texts go through a relay so a gardener's personal number stays private. | P3       | Both     | Uber, Airbnb                         |        |
| COM-16 | Message translation               | Messages translate between English and Spanish.                                   | P3       | Both     | Airbnb                               |        |

## 24. Reviews and community

| ID     | Feature                          | Description                                                    | Priority | Platform | Seen at                           | Status |
| ------ | -------------------------------- | -------------------------------------------------------------- | -------- | -------- | --------------------------------- | ------ |
| REV-01 | Verified reviews                 | Customers who bought can rate and review the seller.           | P0       | Both     | LH; Phase I #13                   |        |
| REV-02 | Seller replies                   | Sellers respond publicly to reviews.                           | P0       | Both     | Phase I #13                       |        |
| REV-03 | Flag a review or listing         | Anyone can report a bad listing or review.                     | P0       | Both     | Required (Apple 1.2); Phase I #13 |        |
| REV-04 | Review requests                  | A friendly request to review after pickup.                     | P1       | Both     | Baseline                          |        |
| REV-05 | Fake review checks               | Catches fake or paid reviews.                                  | P1       | Both     | Amazon, Yelp                      |        |
| REV-06 | Photos in reviews                | Customers add photos to their reviews.                         | P2       | Both     | Etsy                              |        |
| REV-07 | Restock buyer and seller ratings | Gardeners and stand buyers rate each other on Restock trades.  | P2       | Both     | Requested                         |        |
| REV-08 | No-show tracking                 | Sellers mark repeated no-shows so they can require prepayment. | P3       | Both     | Airbnb                            |        |

## 25. Agritourism and events

| ID     | Feature                   | Description                                                                             | Priority | Platform | Seen at                       | Status |
| ------ | ------------------------- | --------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------- | ------ |
| EVT-01 | Events                    | Farm days, u-pick weekends, market days and CSA deadlines on profiles and a local list. | P0       | Both     | LH; Phase I #12 (stretch)     |        |
| EVT-02 | RSVP and add to calendar  | Say you're coming and add the event to your calendar.                                   | P1       | Both     | Baseline                      |        |
| EVT-03 | CSA member farm days      | Invite members to visit the farm, since most lapsed members never did.                  | P2       | Both     | Requested (PFI member survey) |        |
| EVT-04 | Event tickets with limits | Sell tickets with a cap on attendance.                                                  | P2       | Both     | Peek, SimpleTix, Beyonk       |        |
| EVT-05 | Timed u-pick booking      | Book a time slot for pick-your-own.                                                     | P2       | Both     | Beyonk, Peek                  |        |
| EVT-06 | Classes and workshops     | Book canning, gardening or cooking classes.                                             | P3       | Both     | Peek, SimpleTix               |        |
| EVT-07 | Ticket check-in           | Scan tickets at the gate.                                                               | P3       | App      | Peek                          |        |

## 26. Donations and gleaning

| ID     | Feature                       | Description                                                        | Priority | Platform | Seen at                      | Status |
| ------ | ----------------------------- | ------------------------------------------------------------------ | -------- | -------- | ---------------------------- | ------ |
| DON-01 | Donate surplus to a pantry    | Gardeners and farms offer unsold produce to nearby food pantries.  | P2       | Both     | AmpleHarvest.org             |        |
| DON-02 | Round up for sponsored shares | Shoppers round up at checkout to fund shares for families in need. | P2       | Both     | OFN (donation products); Gap |        |
| DON-03 | Food pantry map               | Shows nearby pantries that accept fresh produce.                   | P3       | Both     | AmpleHarvest.org             |        |
| DON-04 | Gleaning calls                | Farms invite volunteers to harvest leftover crops for donation.    | P3       | Both     | Glean, CropMobster           |        |
| DON-05 | Surplus alerts                | Community-wide alerts when a big surplus needs a home fast.        | P3       | Both     | CropMobster                  |        |
| DON-06 | Donation receipts             | Receipts for donated food or money for tax records.                | P3       | Web      | Gap                          |        |
| DON-07 | Donation totals               | Pounds and dollars donated, for farm records and impact reports.   | P3       | Web      | Gap                          |        |

## 27. Dashboards and analytics

| ID     | Feature                              | Description                                                                                  | Priority | Platform | Seen at                                   | Status |
| ------ | ------------------------------------ | -------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------- | ------ |
| ANA-01 | Overview dashboard                   | The seller's home screen: today's orders, pickups, what to harvest and pack, and sales.      | P0       | Both     | LFM, Square, Etsy; Phase I #24            |        |
| ANA-02 | Sales summary                        | Totals by day, week, product and channel (online, stand, market, CSA, Restock).              | P0       | Both     | LFM; Phase I #25                          |        |
| ANA-03 | Payout report                        | What was paid out, when and for which orders.                                                | P1       | Web      | LL                                        |        |
| ANA-04 | Sales reports with export            | Sales by product, customer, location and channel, downloadable.                              | P1       | Web      | LL, LFM                                   |        |
| ANA-05 | Sales by location                    | Compare stands, markets and pickup sites.                                                    | P1       | Both     | LFM                                       |        |
| ANA-06 | Advanced analytics                   | The full Farm Pro analytics package below (rows ANA-07 to ANA-16), offered as one upgrade.   | P2       | Both     | GC, Square; Vision #7                     |        |
| ANA-07 | What sells, sits and gets thrown out | By crop, week and channel.                                                                   | P2       | Both     | Vision #7                                 |        |
| ANA-08 | Profit by crop and channel           | Profit, not just revenue, once costs are entered.                                            | P2       | Both     | Vision #7                                 |        |
| ANA-09 | Customer insights                    | Repeat rate, new versus returning and top customers.                                         | P2       | Both     | Shopify                                   |        |
| ANA-10 | CSA retention                        | Renewal rates by season, share type and pickup site.                                         | P2       | Web      | Farmigo                                   |        |
| ANA-11 | Members likely to leave              | Flags CSA members who seem likely to drop so the farm can check in.                          | P2       | Both     | Vision #7                                 |        |
| ANA-12 | Local price comparison               | What the same item sells for within 20 miles this week (anonymous, opt-in).                  | P2       | Both     | Etsy; Vision #7                           |        |
| ANA-13 | Shop traffic                         | Profile views, searches that found you and conversion.                                       | P2       | Both     | Etsy                                      |        |
| ANA-14 | Local search demand                  | What people nearby are searching for but can't find.                                         | P2       | Both     | Etsy                                      |        |
| ANA-15 | Grant and impact reports             | Farms paid, local dollars, SNAP dollars and pounds sold, ready for funders.                  | P2       | Web      | Vision #9; Requested (MSU food hub study) |        |
| ANA-16 | Custom dashboards                    | Pick which numbers and charts appear on your dashboard.                                      | P2       | Web      | Requested (MSU food hub study)            |        |
| ANA-17 | Scheduled reports                    | Reports emailed weekly or monthly.                                                           | P2       | Web      | Shopify, Square                           |        |
| ANA-18 | Demand forecasts                     | Expected demand next week and next season.                                                   | P3       | Both     | Tend; Vision #7                           |        |
| ANA-19 | Weather and holiday effects          | How stand sales change with weather, holidays and nearby listings.                           | P3       | Both     | Vision #7                                 |        |
| ANA-20 | Add-on rates                         | How often members add extras to their shares.                                                | P3       | Web      | Farmigo                                   |        |
| ANA-21 | Ask questions about your numbers     | Ask in plain words ("which week sold the most eggs?") and get the answer from your data.     | P3       | Both     | Etsy                                      |        |
| ANA-22 | Regional food data                   | Aggregated, opt-in regional data for extension services and planners. Never farm-level data. | P3       | Web      | Vision (Phase 3)                          |        |

## 28. Farm operations and traceability

| ID     | Feature                         | Description                                                                                                                    | Priority | Platform | Seen at                         | Status |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- | ------------------------------- | ------ |
| OPS-01 | Lot codes on sales              | Each sale carries the lot it came from.                                                                                        | P2       | Both     | LFM, Tend, FB                   |        |
| OPS-02 | Recall notices                  | Notifies every buyer who got an affected lot.                                                                                  | P2       | Both     | Requested (MSU food hub study)  |        |
| OPS-03 | Food safety traceability export | A quick traceability record export for FSMA 204 (compliance date July 20, 2028) for farms selling to grocers and institutions. | P2       | Web      | LFM; Vision #9                  |        |
| OPS-04 | Farm labels                     | Labels with the farm's name, address and phone, which can help farms qualify for traceability exemptions.                      | P2       | Both     | Requested (FDA exemption rules) |        |
| OPS-05 | Certification records           | Store certifications with expiry reminders.                                                                                    | P2       | Both     | FB                              |        |
| OPS-06 | Meat orders by hanging weight   | Take a deposit on estimated weight and charge the balance once the hanging weight is known.                                    | P2       | Both     | GC                              |        |
| OPS-07 | Cut sheets                      | Customers fill in how they want their meat cut.                                                                                | P2       | Both     | Gap; CutSheetPro (Shopify app)  |        |
| OPS-08 | Processor link                  | Send cut sheets to the processor, book slots and get weights back.                                                             | P3       | Web      | Gap                             |        |
| OPS-09 | Harvest planner                 | Combines orders, field availability and storage into a harvest plan.                                                           | P3       | Both     | Tend                            |        |
| OPS-10 | Crop planning                   | Plan plantings and estimated yields.                                                                                           | P3       | Both     | Tend, FB                        |        |
| OPS-11 | Crew tasks                      | Assign harvest and packing tasks to team members.                                                                              | P3       | Both     | Tend, FB                        |        |
| OPS-12 | Crew time tracking              | Track crew hours.                                                                                                              | P3       | App      | FB                              |        |
| OPS-13 | Farm document storage           | Store food safety plans, licenses and insurance documents.                                                                     | P3       | Web      | FB                              |        |
| OPS-14 | Cottage food and label guidance | Plain guidance on state cottage food and labeling rules.                                                                       | P3       | Both     | Gap                             |        |
| OPS-15 | Soil and field records          | Soil tests and field records for certification.                                                                                | P3       | Both     | Tend                            |        |
| OPS-16 | Livestock records               | Animal health, breeding and herd records.                                                                                      | P3       | Both     | FB                              |        |
| OPS-17 | Equipment records               | Maintenance and service logs.                                                                                                  | P3       | Both     | FB                              |        |

## 29. Seller plans and billing

| ID     | Feature                                | Description                                                                                                             | Priority | Platform | Seen at                               | Status |
| ------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------- | ------ |
| PLN-01 | Free to list and sell                  | Farmers, gardeners and customers join free.                                                                             | P0       | Both     | Square, Etsy; Vision; Phase I #3, #21 |        |
| PLN-02 | Small fee per sale                     | A clear, small fee on each sale, with no monthly fee.                                                                   | P0       | Both     | Etsy, Square; Vision; Phase I #21     |        |
| PLN-03 | Pricing page                           | Plain explanation of what's free and what costs money.                                                                  | P0       | Web      | Baseline; Phase I #3                  |        |
| PLN-04 | Farm Pro plan                          | A paid plan (roughly $15 to $40 a month) for CSA tools, full analytics, the text-order inbox, imports and integrations. | P1       | Both     | LL, GC, B2D (tiers); Vision           |        |
| PLN-05 | Plan features unlock by tier           | Pro features switch on with the plan and off on downgrade.                                                              | P1       | Both     | LL, GC, B2D                           |        |
| PLN-06 | Upgrade, downgrade and cancel yourself | Change plans without calling anyone.                                                                                    | P1       | Web      | Shopify                               |        |
| PLN-07 | Manage plans on the website            | Plans are bought and managed on the website, which keeps the app within app store purchase rules.                       | P1       | Web      | Required (Apple 3.1.1)                |        |
| PLN-08 | Billing history                        | Download plan invoices and receipts.                                                                                    | P1       | Web      | Baseline                              |        |
| PLN-09 | Gentle downgrade                       | When a plan ends, the shop stays live and the data stays put, with only Pro features turned off.                        | P1       | Both     | Gap (trust after the Harvie shutdown) |        |
| PLN-10 | Hub and co-op plan                     | A flat, all-inclusive price for hubs and co-ops.                                                                        | P2       | Web      | LFM; Vision                           |        |
| PLN-11 | Free trial                             | Try Farm Pro free for a few weeks.                                                                                      | P2       | Web      | Shopify                               |        |
| PLN-12 | Annual billing discount                | Pay yearly for a lower price.                                                                                           | P2       | Web      | LL                                    |        |
| PLN-13 | Seasonal billing                       | Pay only during the selling season.                                                                                     | P2       | Web      | CSAw, Farmigo (pay on deliveries)     |        |
| PLN-14 | Add-ons                                | Extra text message credits, team seats or locations.                                                                    | P3       | Web      | LL, LFM                               |        |
| PLN-15 | Lower card fees on higher plans        | Lower per-sale rates on paid plans.                                                                                     | P3       | Web      | LL, Shopify                           |        |
| PLN-16 | Nonprofit and co-op discounts          | Discounts or pay-what-you-can pricing for nonprofits and co-ops.                                                        | P3       | Web      | OFN                                   |        |

## 30. Team and permissions

| ID      | Feature                       | Description                                                                                 | Priority | Platform | Seen at                                         | Status |
| ------- | ----------------------------- | ------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------------- | ------ |
| TEAM-01 | Owner and staff               | A seller account can have an owner and staff members.                                       | P0       | Both     | Phase I spec                                    |        |
| TEAM-02 | Invite team members           | Invite helpers by email or phone, each with their own login (no password sharing).          | P1       | Both     | Etsy, FB                                        |        |
| TEAM-03 | Family helper access          | A son, daughter or farmhand gets limited access to help with listings, orders and messages. | P1       | Both     | Etsy, Airbnb; Requested (Hmong farmer research) |        |
| TEAM-04 | Roles                         | Ready-made roles: owner, manager, packer, market staff and bookkeeper.                      | P2       | Both     | Airbnb, Shopify                                 |        |
| TEAM-05 | Limits on staff               | Keep staff away from refunds, payouts and finances.                                         | P2       | Both     | Etsy                                            |        |
| TEAM-06 | Activity log                  | See who changed what, and when.                                                             | P2       | Web      | Etsy, FB                                        |        |
| TEAM-07 | Accountant access             | Read-only access for a bookkeeper or accountant.                                            | P2       | Web      | Requested                                       |        |
| TEAM-08 | Several businesses, one login | One person manages several farms or a hub and its farms.                                    | P3       | Both     | Shopify                                         |        |
| TEAM-09 | Transfer ownership            | Hand a farm account to a new owner, such as the next generation.                            | P3       | Web      | Baseline                                        |        |

## 31. Privacy, compliance and accessibility

| ID     | Feature                                  | Description                                                                             | Priority | Platform | Seen at                       | Status |
| ------ | ---------------------------------------- | --------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------- | ------ |
| PRV-01 | Privacy policy and terms                 | Clear privacy policy and terms, linked inside the app.                                  | P0       | Both     | Required (Apple, state law)   |        |
| PRV-02 | Seller rules and banned items            | What may and may not be sold (for example, rules for eggs, raw milk and cottage foods). | P0       | Both     | Etsy; Vision                  |        |
| PRV-03 | "Your data is yours" page                | A plain promise on data ownership and easy export.                                      | P0       | Web      | Vision; Phase I #4            |        |
| PRV-04 | Accessible design                        | Built to the WCAG 2.2 AA accessibility standard, without add-on overlay widgets.        | P0       | Both     | Required (ADA risk)           |        |
| PRV-05 | App store privacy labels                 | Accurate privacy details in the App Store and Google Play listings.                     | P0       | App      | Required (Apple, Google Play) |        |
| PRV-06 | Age rating                               | Rated for adults and not aimed at children under 13.                                    | P0       | App      | Required (Apple, COPPA)       |        |
| PRV-07 | Download my personal data                | Anyone can download their own data.                                                     | P1       | Both     | Required (state privacy laws) |        |
| PRV-08 | Cookie choices and "do not sell" signals | Opt out of tracking and honor the browser's Global Privacy Control signal.              | P1       | Web      | Required (CA, CO, CT, OR, NH) |        |
| PRV-09 | Privacy requests                         | Handles requests to see, correct or delete personal data, on time.                      | P1       | Web      | Required (state privacy laws) |        |
| PRV-10 | Precise location only with permission    | Exact location is used only when people choose to share it, and never sold.             | P1       | Both     | Required (Oregon)             |        |
| PRV-11 | Text consent records                     | Keeps a record of who agreed to receive marketing texts.                                | P1       | Web      | Required (texting rules)      |        |
| PRV-12 | Accessibility statement                  | A page describing accessibility and how to report problems.                             | P1       | Web      | Requested (ABA guidance)      |        |
| PRV-13 | Data clean-up                            | Old data the platform no longer needs is deleted on a schedule.                         | P2       | Web      | Baseline                      |        |

## 32. Admin and moderation

| ID     | Feature                      | Description                                                                      | Priority | Platform | Seen at                            | Status |
| ------ | ---------------------------- | -------------------------------------------------------------------------------- | -------- | -------- | ---------------------------------- | ------ |
| ADM-01 | Admin console                | Staff look up users, sellers and orders to help people.                          | P0       | Web      | CSAw; Phase I spec                 |        |
| ADM-02 | Flag review queue            | Staff review flagged listings, reviews and messages.                             | P0       | Web      | Required (Apple 1.2); Phase I spec |        |
| ADM-03 | Farm claim review            | Staff check farm claims that can't be confirmed automatically.                   | P0       | Web      | Phase I spec                       |        |
| ADM-04 | Import review                | Staff help finish imports that need a hand.                                      | P0       | Web      | Phase I spec                       |        |
| ADM-05 | Block a user                 | Anyone can block an abusive user.                                                | P0       | Both     | Required (Apple 1.2)               |        |
| ADM-06 | Report a user or message     | Report a person or message for staff review.                                     | P0       | Both     | Required (Apple 1.2)               |        |
| ADM-07 | Banned item and word filters | Automatically holds listings and messages with banned items or abusive language. | P1       | Web      | Required (Apple 1.2)               |        |
| ADM-08 | Problem resolution           | Buyer reports a problem, seller responds and staff step in if needed.            | P1       | Both     | Etsy, Airbnb                       |        |
| ADM-09 | Payout holds for new sellers | Hold early payouts briefly to prevent fraud.                                     | P1       | Web      | Etsy                               |        |
| ADM-10 | View as user, with a record  | Support sees what a user sees, and every visit is logged.                        | P1       | Web      | CSAw                               |        |
| ADM-11 | Network health numbers       | Sales, active sellers, and how often searches find something nearby, by area.    | P1       | Web      | Uber, DoorDash                     |        |
| ADM-12 | Area launch controls         | Turn on new regions one at a time as the network grows.                          | P1       | Web      | Vision                             |        |
| ADM-13 | Help content editor          | Staff edit help articles, guides and state selling rules.                        | P1       | Web      | Baseline                           |        |
| ADM-14 | Appeals                      | Sellers can appeal a removed listing or suspension.                              | P2       | Both     | Etsy                               |        |
| ADM-15 | Fee and promo controls       | Staff set fees, credits and promotions.                                          | P2       | Web      | Baseline                           |        |
| ADM-16 | Seller announcements         | Send announcements to all sellers or one region.                                 | P2       | Web      | Baseline                           |        |

## 33. Integrations and API

| ID     | Feature            | Description                                                                        | Priority | Platform | Seen at                          | Status |
| ------ | ------------------ | ---------------------------------------------------------------------------------- | -------- | -------- | -------------------------------- | ------ |
| API-01 | Zapier and Make    | Connect to thousands of apps without code.                                         | P2       | Web      | LL, GC                           |        |
| API-02 | Google Sheets sync | Keep orders or sales flowing into a Google Sheet.                                  | P2       | Web      | Requested                        |        |
| API-03 | Shopify sync       | Sync products and orders with a farm's Shopify store.                              | P3       | Web      | Tend                             |        |
| API-04 | Public API         | Let farms and hubs connect their own tools.                                        | P3       | Web      | Shopify, Tend; LFM (coming soon) |        |
| API-05 | Webhooks           | Alert other systems when an order or stock change happens.                         | P3       | Web      | Tend                             |        |
| API-06 | Data feed for hubs | Raw data access for hubs that run their own reports.                               | P3       | Web      | LFM                              |        |
| API-07 | Hub data exchange  | Exchange orders and invoices with large buyers and other hubs in standard formats. | P3       | Web      | LFM                              |        |

## 34. Import and export

| ID     | Feature                              | Description                                                              | Priority | Platform | Seen at                     | Status |
| ------ | ------------------------------------ | ------------------------------------------------------------------------ | -------- | -------- | --------------------------- | ------ |
| IMP-01 | Spreadsheet import                   | Upload a CSV or Excel file of products, prices or customers.             | P0       | Web      | Vision #8; Phase I #32      |        |
| IMP-02 | Column matching                      | Match spreadsheet columns to fields.                                     | P0       | Web      | Phase I #32                 |        |
| IMP-03 | Review before import                 | Check and fix rows before anything is saved.                             | P0       | Web      | Phase I #32                 |        |
| IMP-04 | Square and Shopify import            | Ready-made templates for Square and Shopify exports.                     | P0       | Web      | Vision #8; Phase I #32      |        |
| IMP-05 | LFM, Local Line and Barn2Door import | Bring in exports from other farm platforms.                              | P0       | Web      | Vision #8; Phase I #32      |        |
| IMP-06 | Hands-on import help                 | Our team moves a farm's data by hand when needed.                        | P0       | Web      | B2D; Vision #8; Phase I #32 |        |
| IMP-07 | Export your business data            | Download customers, products, orders and sales as spreadsheets any time. | P0       | Web      | CSAw; Vision; Phase I #26   |        |
| IMP-08 | Import CSA members and subscriptions | Bring in members, share types and balances mid-season.                   | P1       | Web      | Requested                   |        |
| IMP-09 | Complete export                      | Everything (messages, CSA history, photos, invoices) in one download.    | P1       | Web      | CSAw                        |        |
| IMP-10 | Free export after leaving            | Former sellers can still download their data, at no charge.              | P1       | Web      | Gap (LL charges $150)       |        |
| IMP-11 | Automatic backups                    | Scheduled exports sent to the farm's email or cloud drive.               | P2       | Web      | Requested                   |        |
| IMP-12 | Harvie export import                 | A template for farms with old Harvie exports.                            | P2       | Web      | Vision #8                   |        |
| IMP-13 | Facebook page import                 | Pull a farm's name, photos and details from its Facebook page.           | P3       | Web      | Vision #8                   |        |

## 35. Offline and mobile

| ID     | Feature                          | Description                                                                                 | Priority | Platform | Seen at                                                 | Status |
| ------ | -------------------------------- | ------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------- | ------ |
| OFF-01 | Install to home screen           | Add the website to a phone's home screen and use it like an app.                            | P0       | Web      | Phase I W1                                              |        |
| OFF-02 | "Waiting to send" bar            | Shows "3 updates will send when you're back online," with a list.                           | P0       | Both     | Phase I W2                                              |        |
| OFF-03 | Work with no signal              | Availability changes, stand and market sales and Restock posts work offline and send later. | P0       | Both     | Vision #3; Phase I offline rules                        |        |
| OFF-04 | Saved copies for offline viewing | Today's orders, pickup lists, the catalog and viewed profiles stay readable offline.        | P0       | Both     | Phase I offline rules                                   |        |
| OFF-05 | Customer info offline            | Customers' saved sellers, orders and CSA pickup details stay readable offline.              | P0       | Both     | Phase I offline rules                                   |        |
| OFF-06 | Get the app page                 | A page and banner for app store links, hidden until launch.                                 | P0       | Web      | Phase I W3                                              |        |
| OFF-07 | iPhone and Android apps          | The companion app with the same account as the website.                                     | P0       | App      | Vision; Phase I outline                                 |        |
| OFF-08 | Full offline app                 | Everything a seller does on a normal day works offline in the app and syncs later.          | P0       | App      | Vision #3; Phase I outline                              |        |
| OFF-09 | Voice listing with no signal     | Turns spoken harvest lists into listings on the phone itself, even with no connection.      | P0       | App      | Vision #3; Phase I #17                                  |        |
| OFF-10 | Links open in the app            | Shared links and printed stand QR codes open the app when it's installed.                   | P1       | Both     | Baseline                                                |        |
| OFF-11 | Low-data mode                    | Lighter pages and smaller images for weak connections.                                      | P2       | Both     | Requested (UW-Madison Extension, Hmong farmer research) |        |
| OFF-12 | Flip-phone selling               | Sellers check orders and pickups by text, not just update stock.                            | P2       | Both     | Vision                                                  |        |

## 36. Search engines and web presence

| ID     | Feature                              | Description                                                       | Priority | Platform | Seen at              | Status |
| ------ | ------------------------------------ | ----------------------------------------------------------------- | -------- | -------- | -------------------- | ------ |
| SEO-01 | Public pages search engines can read | Seller, product and area pages show up in Google.                 | P0       | Web      | Baseline; Phase I #9 |        |
| SEO-02 | Good link previews                   | Shared links show a photo, title and description.                 | P1       | Web      | Baseline             |        |
| SEO-03 | Rich search results                  | Farm, product, review and event details appear in Google results. | P1       | Web      | Baseline             |        |
| SEO-04 | Site maps for search engines         | Helps search engines find every public page.                      | P1       | Web      | Baseline             |        |
| SEO-05 | Area pages                           | Pages like "fresh eggs near Asheville" that list local sellers.   | P2       | Web      | Yelp, Airbnb         |        |
| SEO-06 | Seller search settings               | Sellers edit their page title, description and web address.       | P2       | Web      | LL, Shopify          |        |
| SEO-07 | Old links keep working               | Renamed pages forward old links to the new address.               | P2       | Web      | Shopify              |        |

## 37. Help and support

| ID     | Feature                             | Description                                                                     | Priority | Platform | Seen at                                               | Status |
| ------ | ----------------------------------- | ------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------------------- | ------ |
| HLP-01 | About, How it works and FAQ         | Plain-language pages for each group.                                            | P0       | Web      | Baseline; Phase I #3                                  |        |
| HLP-02 | Help articles                       | Short, searchable how-to articles.                                              | P0       | Web      | Baseline; Phase I #5                                  |        |
| HLP-03 | Contact form                        | Reach support from the website or app.                                          | P0       | Both     | Baseline; Phase I #5                                  |        |
| HLP-04 | Published support contact           | A support email or contact details shown publicly.                              | P0       | Both     | Required (Apple 1.2)                                  |        |
| HLP-05 | New seller checklist                | A short checklist that gets a new seller to a first sale.                       | P1       | Both     | Requested                                             |        |
| HLP-06 | Tips on screens                     | Small hints on screens where people tend to get stuck.                          | P2       | Both     | Baseline                                              |        |
| HLP-07 | Spanish support                     | Human help in Spanish.                                                          | P2       | Both     | Gap (LL offers Spanish screens, English-only support) |        |
| HLP-08 | Chat support                        | Live chat with support.                                                         | P2       | Both     | B2D, Shopify                                          |        |
| HLP-09 | Videos and office hours             | How-to videos, webinars and regular drop-in sessions.                           | P2       | Web      | OFN, B2D                                              |        |
| HLP-10 | Status page                         | Shows whether everything is working.                                            | P2       | Web      | Baseline                                              |        |
| HLP-11 | Feature requests and public roadmap | Users suggest and vote on features and see what's coming.                       | P3       | Web      | LocallyGrown                                          |        |
| HLP-12 | Quiet help answers                  | Answers common questions from our help articles, with a human always reachable. | P3       | Both     | LocallyGrown; Requested (Penn State Extension)        |        |
| HLP-13 | Phone support                       | Phone help on paid plans.                                                       | P3       | Both     | Shopify, Square                                       |        |

## 38. Localization

| ID     | Feature                           | Description                                                           | Priority | Platform | Seen at                                | Status |
| ------ | --------------------------------- | --------------------------------------------------------------------- | -------- | -------- | -------------------------------------- | ------ |
| LOC-01 | US units and formats              | Pounds, dozens, bunches, US dates and dollars.                        | P0       | Both     | Baseline                               |        |
| LOC-02 | Spanish screens                   | The whole website and app in Spanish.                                 | P1       | Both     | LL; Requested (LocallyGrown roadmap)   |        |
| LOC-03 | Spanish emails and texts          | Order, pickup and CSA messages in Spanish.                            | P1       | Both     | Requested (LocallyGrown roadmap)       |        |
| LOC-04 | Each person's own language        | A buyer and a seller each see the app in their own language.          | P2       | Both     | Airbnb                                 |        |
| LOC-05 | Bilingual shops                   | Sellers show product names and descriptions in two languages.         | P2       | Both     | LL                                     |        |
| LOC-06 | Picture-first screens             | Icons and photos for people more comfortable with pictures than text. | P2       | Both     | Requested (Hmong farmer research)      |        |
| LOC-07 | More languages                    | Hmong, Vietnamese and others for immigrant farmer communities.        | P3       | Both     | Gap; Requested (Hmong farmer research) |        |
| LOC-08 | Voice listing in other languages  | Say what you picked in Spanish or Hmong and get a listing.            | P3       | App      | Requested (Hmong farmer research)      |        |
| LOC-09 | Automatic translation of listings | Product descriptions translated automatically.                        | P3       | Both     | LFM (Weglot)                           |        |
| LOC-10 | Other currencies                  | Prices in other currencies, if we ever expand outside the US.         | P3       | Both     | LL                                     |        |

---

## Sources

**Our own documents:** Feature outline - Phase I MVP (Dec 13, 2026); Website-only Phase I - features and technical spec (Dec 14, 2026); Product vision - the farm network app (v2); Local food marketplace software landscape and its notes folder.

**Competitors and comparable products**

- Local Food Marketplace: [pricing](https://home.localfoodmarketplace.com/pricing/), [CSA solutions](https://home.localfoodmarketplace.com/solutions-csas/), [updates](https://home.localfoodmarketplace.com/category/updates/)
- Local Line: [pricing](https://localline.co/pricing-for-farms), [features](https://localline.co/features), [orders](https://localline.co/orders), [Box Swaps](https://www.localline.co/blog/introducing-box-swaps), [2025 highlights](https://www.localline.co/blog/2025-local-line-highlights), [restaurant and grocer launches](https://www.localline.co/blog/everything-we-launched-for-restaurants-and-grocers), [subscription policies](https://support.localline.ca/kb/subscription-policies-1)
- Barn2Door: [pricing](https://barn2door.com/pricing), [overview](https://barn2door.com/overview), [QuickBooks Online](https://barn2door.com/quickbooks-online)
- GrazeCart: [pricing](https://grazecart.com/pricing), [subscription portal](https://help.grazecart.com/hc/en-us/articles/4410206178708-Customer-Subscription-Portal), [custom butcher orders](https://www.grazecart.com/blog/custom-butcher-orders), [text message orders](https://www.grazecart.com/blog/farm-stores-text-message-orders)
- CSAware: [features](https://csaware.com/features.html)
- GrownBy: [GrownBy 3.7](https://medium.com/farm-generations-cooperative/grownby-3-7-is-live-7af5c97d0d9b), [GrownBy Register on the App Store](https://apps.apple.com/app/id6756499002)
- Open Food Network: [features](https://openfoodnetwork.org/features/), [UK software](https://about.openfoodnetwork.org.uk/our-software/), [OFN USA 2025 newsletter](https://buttondown.com/hello-usa/archive/2025-spring-newsletter-important-updates-for)
- Tend: [Tend vs Local Line](https://tend.com/resources/comparison/tend-local-line), [order management](https://www.tend.com/feature/farming-order-management), [traceability](https://tend.com/feature/produce-traceability-software)
- Farmbrite: [features](https://farmbrite.com/features)
- Farmigo: [features](https://farmigo.com/features)
- Others: [Routific farm delivery](https://www.routific.com/farm-delivery-software), [Marketspread](https://marketspread.com/manage/farmers-market/), [LocallyGrown roadmap](https://locallygrown.net/roadmap), [Faire Direct](https://www.faire.com/blog/selling/how-to-use-faire-direct), [Etsy September 2026 seller update](https://www.valueaddedresource.net/etsy-seller-update-september-2026/), [Airbnb co-hosts](https://www.airbnb.com/help/article/1534?locale=en), [Shopify pricing](https://www.shopify.com/pricing), [Square plans](https://squareup.com/us/en/press/unified-pricing-and-packaging), [Square scales](https://squareup.com/help/article/7406), [Stripe Billing](https://stripe.com/en-us/billing/pricing)

**Farmer, buyer and researcher requests**

- [Practical Farmers of Iowa CSA retention report](https://practicalfarmers.org/wp-content/uploads/2018/10/CSA-Retention-Report.pdf)
- [CCOF: choosing CSA software](https://ccof.org/news/things-to-consider-when-choosing-csa-software/)
- [MSU food hub IT platform study](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- [USU Extension: Double Up CSA programs](https://extension.usu.edu/smallfarms/research/double-up-food-bucks-CSA-program-utah.php)
- [Cornell Chronicle: online SNAP produce](https://news.cornell.edu/stories/2026/06/online-grocery-shopping-could-bring-more-fresh-produce-snap-families)
- [UW-Madison Extension WINI toolkit](https://health.extension.wisc.edu/foodshare-at-farmers-markets/wisconsin-nutrition-incentive-partner-network/wini-nutrition-incentives-full-toolkit-2026/)
- [Penn State Extension: AI for farm marketing](https://extension.psu.edu/using-ai-to-support-direct-to-consumer-farm-marketing)
- [Homegrown: farm stand payments](https://findhomegrown.com/blog/farm-stand-payment-options)
- [Hmong farmer research (arXiv 2602.13119)](https://arxiv.org/html/2602.13119v1)
- [AmpleHarvest coverage in The Packer](https://www.thepacker.com/news/sustainability/too-many-tomatoes-how-home-gardeners-are-finding-good-home-surplus-produce)
- [Cornell Small Farms: wholesale bookkeeping](https://smallfarms.cornell.edu/2019/01/14/use-your-bookkeeping-system-to-communicate-more-effectively-with-wholesale-customers)
- [FDA FSMA exemptions](https://www.fda.gov/food/food-safety-modernization-act-fsma/exemptions-relevant-produce-farms-under-produce-safety-rule-and-food-traceability-rule)

**App store and legal requirements**

- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple: offering account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [FIDO Alliance Passkey Index 2026](https://fidoalliance.org/passkey-index-2026/)
- [ABA Business Law Today on ADA website suits](https://businesslawtoday.org/2025/08/digital-accessibility-under-title-iii-of-the-ada-recent-developments-and-risk-mitigation-best-practices/)
- [Ketch: US state privacy laws](https://www.ketch.com/blog/posts/us-privacy-laws)

**Caveats:** "Seen at" means a vendor's own pages or app listing mention the feature. These are marketing claims, not tested by us. "Gap" means no product we checked was seen offering it, not proof that none does. Competitor coverage of newer or smaller products (Farmigo's revival, GrownBy release dates) could not be fully confirmed.
