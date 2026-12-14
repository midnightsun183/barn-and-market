# Gaps and "outside the box" opportunities in software for small farms, food hubs and CSAs (as of Dec 2026)

Scope note: research was capped at about 20 tool calls. Some candidate gap areas were checked against primary or near-primary sources: food hub IT needs, FSMA 204 dates, SNAP online, LFPA cuts, meat-share workflows, farmer adoption barriers, and multilingual or low-literacy needs. Other areas were not verified: native apps, AI, accounting depth, BNPL, data portability, Open Food Network and Harvie specifics. Those are listed under Gaps and should not be stated as fact without further checking.

## Q1. What do food hubs themselves say is missing from their software? (reporting, logistics, inventory, traceability, forecasting)

### Takeaway
A Michigan State University study of statewide food hub IT platforms found that no evaluated solution was "perfect." The persistent gaps were reporting, cross-hub visibility, demand forecasting and pre-season agreements, logistics/route planning, shelf-life inventory, lot-level traceability with automated recall notices, and invoicing that reflects substitutions. Hubs also lean heavily on grants and institutional (school) sales, so reporting for grants and procurement is a structural need.

### Cited Findings
- Hubs called reporting "a critical feature for hubs and one that is lacking for many in their current solutions." They want customizable dashboards, raw data downloads and statewide views. — [MSU CRFS, MI Food Hub IT Platform Feasibility Study (public summary)](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- Buyers and hubs can see only the producers in their own narrow network. Hubs want real-time, cross-hub views of product availability and pricing. — [same](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- Growers and buyers have no shared way to track historical sales, forecast demand or make pre-season agreements. The study links this to gluts of common products. — [same](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- The study calls fulfillment "one of the most challenging aspects of food." Hubs need route planning, third-party logistics management and delivery tracking. — [same](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- Other wants named in the study:
  - inventory tracked by shelf life and age, with ordered/received/booked status and scanner integration
  - lot numbers, source-identified products and automated recall notices
  - invoices that reflect substitutions, automatic margin calculation and payment reminders
  - integration with each hub's internal software, without double data entry
  - CSA members managing their own weekly orders
  — [same](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- The study found hub business models vary too much for one system to fit them all. — [same](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)
- The 2025 National Food Hub Survey had 100 respondent hubs in 27 states plus DC, using 2024 data. Headline themes were rising sales to schools and high dependence on grant funding. Report sections include technical assistance and network needs, and institutional sales. — [MSU CRFS, 2025 National Food Hub Survey Executive Summary](https://www.canr.msu.edu/resources/2025-national-food-hub-survey-executive-summary)

### Inferences
- Gaps that hubs themselves name are the strongest-evidence opportunities:
  - grant and funder reporting dashboards
  - demand forecasting tied to pre-season grower commitments ("forward contracting")
  - cross-hub inventory sharing or interoperability
  - substitution-aware invoicing
- Because grant dependence is high, built-in grant and impact reporting is a likely differentiator. Examples: local dollars returned to farms, number of farms served, SNAP dollars, and pounds delivered to schools. I found no vendor marketing this as a core module (unverified).
- Interoperability between hubs is a white space. Open Food Network's open-source, multi-hub model is the closest conceptually, but this was not verified in this pass.

### Gaps
- The full 2025 survey PDF (technology-use percentages, software named, top challenges) was not retrieved. The landing page gives only headlines.
- The date of the MSU feasibility study was not confirmed from the fetched summary. It may predate several current vendors' features.

## Q2. Food safety / traceability (FSMA 204): what is the regulatory timeline and is software ready?

### Takeaway
FDA extended the FSMA 204 Food Traceability Rule compliance date by 30 months, from January 20, 2026 to July 20, 2028. Lot-level traceability is a named hub want. Among the incumbents, Local Food Marketplace sells it as a paid add-on rather than a base feature.

### Cited Findings
- FDA delayed the FSMA 204 compliance date by 30 months from the original January 20, 2026. — [Food Safety Magazine](https://food-safety.com/articles/10245-fda-delays-fsma-204-traceability-rule-compliance-date-by-30-months)
- NC State Extension states the new date as July 20, 2028. — [NC State Extension, Jan 2026](https://foodbusiness.ces.ncsu.edu/2026/01/fda-fsma-204-food-traceability-rule/); also [NC State, "July 20, 2028"](https://foodbusiness.ces.ncsu.edu/news/fda-fsma-204-food-traceability-rule-july-20-2028/)
- Local Food Marketplace puts traceability and lot tracking in its "Advanced Inventory Management" add-on ($49–$99/mo by tier). Its "Local Food Network" add-on lists farm-to-plate traceability across transfers. — [LFM pricing page](https://home.localfoodmarketplace.com/pricing/)
- Hubs want lot numbers, source-identified products and automated recall notices. — [MSU IT feasibility study](https://www.canr.msu.edu/foodsystems/uploads/files/mi_food_hub_it_platform_feasibility_study_public_summary.pdf)

### Inferences
- The 2028 deadline creates a roughly 18-month window (from Dec 2026) for "FSMA 204-ready by default" features in hub software. These would include Key Data Elements and Critical Tracking Events capture at receiving and shipping, traceability lot codes, and a 24-hour sortable spreadsheet export.
- Many small farms are likely exempt or partially exempt. Hubs that sell to grocers or institutions may still face buyer-driven traceability demands. Low-cost or bundled traceability is therefore a plausible differentiator.

### Gaps
- Exemption thresholds for small farms and direct-to-consumer sales were not confirmed from the fetched sources. Check FDA's FSMA 204 pages directly.
- I did not check whether Local Line, Barn2Door, GrazeCart, Harvie, OFN or GrownBy support lot codes or 204 exports.

## Q3. SNAP/EBT online, incentives (Double Up, GusNIP), WIC/FMNP

### Takeaway
SNAP online for direct-marketing farms is now possible but still niche.
- GrownBy (via a USDA/MarketLink route) offers it free to farms.
- Local Food Marketplace includes it on all plans via the payment provider Forage, after a $999 implementation fee.
- Onboarding is slow: the FNS retailer application can take up to 8 weeks, and test transactions are required.

I found no evidence of online incentive (Double Up/GusNIP) redemption or WIC/FMNP online acceptance in these platforms. That remains a likely gap.

### Cited Findings
- GrownBy route to SNAP online:
  - eligibility check via MarketLink
  - USDA SNAP Retailer Application for an FNS number, which can take up to 8 weeks
  - EBT processor account (FIS/Worldpay)
  - test purchases under USDA's Online Purchasing Pilot
  - GrownBy says it is free for farms.
  — [GrownBy / Farm Generations Cooperative, Medium, ~Feb 2024](https://medium.com/farm-generations-cooperative/your-farm-can-now-accept-snap-online-ac252e25756b)
- GrownBy claimed to be the "first (and currently only)" USDA-approved e-commerce SNAP Online solution for direct-marketing farms. — [same](https://medium.com/farm-generations-cooperative/your-farm-can-now-accept-snap-online-ac252e25756b). Contradicted or outdated: Forage enabled The Hub on the Hill (NY) as the "first food hub in the nation" to accept SNAP online in Jan 2023 — [GlobeNewswire](https://www.globenewswire.com/news-release/2023/01/10/2586239/0/en/Payments-Tech-Startup-Forage-Enables-New-York-s-The-Hub-on-the-Hill-to-Become-First-Food-Hub-in-the-Nation-to-Accept-SNAP-EBT-Payments-Online.html). Local Food Marketplace also announced online SNAP/EBT support — [Progressive Grocer](https://progressivegrocer.com/local-food-marketplace-platform-now-supports-online-snapebt).
- LFM pricing: SNAP is included on every plan with a one-time $999 implementation fee, processed through Forage, with "no ongoing SNAP fees with LFM." — [LFM pricing](https://home.localfoodmarketplace.com/pricing/)
- FNS publishes online SNAP retailer requirements. — [USDA FNS](https://www.fns.usda.gov/snap/retailer/online/requirements)
- NIFA-funded GusNIP projects include "Double Up Food Bucks New York State: innovating technologies," which shows incentive tech is an active, grant-funded area. — [NIFA CRIS project](https://portal.nifa.usda.gov/web/crisprojectpages/1024533-double-up-food-bucks-new-york-state-innovating-technologies-and-expanding-geographies.html)

### Inferences
- **Opportunity:**
  - "SNAP-online-in-a-day" concierge onboarding, handling the FNS application, processor account and test transactions
  - automatic incentive matching (Double Up/GusNIP) at online checkout
  - mixed-tender carts (SNAP-eligible vs. ineligible items, plus incentives, plus card)
  - SNAP on CSA shares (paying per pickup, not upfront)
- These would serve the equity-mission hubs that grant funders favor.
- Pain size: large for mission-driven hubs; low for meat and wholesale-focused farms.

### Gaps
- Not verified: whether Local Line, Barn2Door, GrazeCart, Harvie or OFN (US) support SNAP online.
- Not verified: whether any platform supports online Double Up/GusNIP redemption or WIC/FMNP.
- The number of farms accepting SNAP online nationally was not found.

## Q4. Pricing/feature packaging of the incumbent (LFM) vs. competitors: what is paywalled or missing?

### Takeaway
- **LFM:** functionality is modular and add-on heavy. QuickBooks, Routific route optimization, CSA/subscriptions, traceability, data API and SMS are each separate monthly add-ons. The LFM pricing page mentions no native mobile app, and its two-way "Integration API" is "Coming Soon."
- **Competitors:** Barn2Door competes on marketing and websites with setup fees and merchant fees. Local Line competes on a wholesale marketplace.

### Cited Findings
LFM pricing (billed annually) — [LFM pricing page](https://home.localfoodmarketplace.com/pricing/):
- **Base plans:** hub $149/$249/$349/mo plus custom Enterprise; farm $129/$169/$249/mo.
- **Add-ons:**
  - Advanced Accounting (QBO integration): $49–$99/mo
  - Advanced Logistics & Packing (Routific, delivery tracking): $49–$99/mo, hub plans only
  - Subscriptions & Farm Shares (CSA): $99–$199/mo
  - Advanced Inventory (traceability/lot): $49–$99/mo
  - Data API: $49–$99/mo
  - Marketing SMS: $49/mo per campaign
- **Included in base plans:** Mailchimp integration and bulk email.
- **Producer limits:** 20, 40 or 60 producers by hub tier.
- **Not listed:** Integration API ("Coming Soon"); no mobile app mentioned.

LFM uses Routific for route optimization. — [Routific blog](https://blog.routific.com/local-food-marketplace)

Barn2Door vs. Local Line, per Barn2Door's own comparison (vendor-biased) — [Barn2Door blog](https://www.barn2door.com/blog-all/a-2025-comparison-of-barn2door-and-local-line):
- **Barn2Door:** $399–$599 setup fee, $99–$299/mo, 1–3% "merchant support fees," custom websites, SEO/"AEO."
- **Local Line:** no setup fee, $99–$399/mo, 1–2% markup on wholesale products, wholesale marketplace (which Barn2Door says it lacks).

### Inferences
- Stacked add-ons put a full-featured LFM hub at roughly $500–$700+/mo. Example: Standard $249 + CSA $129 + accounting $59 + logistics $59 + inventory $59 = $555/mo, before SNAP setup. This is my arithmetic from the list prices.
- This feeds the "fees don't make sense at my scale" barrier (Q5). An "all-in, transparent" price tier, or a revenue-share model for tiny farms, is an opening.
- Open APIs and data portability look underdeveloped across the category: LFM's two-way API is still "coming soon," and its data API is a paid add-on.

### Gaps
- Feature-by-feature verification of native iOS/Android apps across vendors was not done. Recheck app stores: GrownBy has an iOS app — [App Store](https://apps.apple.com/us/app/grownby/id1541472515).
- Harvie and Open Food Network pricing and features were not fetched.

## Q5. Farmer-side barriers to adopting online sales tools (scale, fees, skills, relationships)

### Takeaway
A 2026 peer-reviewed study of California direct-market farmers found the main barriers to selling online were:
- scale too small for online sales
- fees that don't make economic sense
- a preference for in-person relationships
- missing skills, time or money to manage tools

Many farmers also worried that digitalization favors large competitors.

### Cited Findings
- Pesci & Galt (2026), *Agriculture and Human Values* 43:39 — [Springer](https://link.springer.com/article/10.1007/s10460-026-10845-1):
  - Method: 28 interviews with California direct-market farmers (12 sold online, 16 did not).
  - Barriers (number of farmers citing each): scale too small (9), fees don't make economic sense (6), preference for in-person/farmers markets (6), lack of skills for specific tools (5), no funds to pay someone to manage tools (4), no time or energy to build a website (4), low interest in social media (4).
  - Drivers of online presence: customer connection (17), promotion and sales (15), confirming the farm is real (11).
  - Attitudes: 11 of 28 worried that digitalization disconnects people from farms or favors large competitors.

### Inferences
- **Opportunities:**
  - "zero-setup" low-tier offerings (SMS or social-link ordering)
  - done-for-you onboarding
  - features that strengthen rather than replace the relationship, such as farm stories, pickup-day messaging, and pre-orders for farmers market pickup
- "Pre-order for market pickup" is a plausible underserved use case, given the strong preference for in-person markets.

### Gaps
- The study is California-only with a small sample. No national quantitative survey of farmer software pain points was retrieved.

## Q6. Livestock / meat-share processing (hanging weight, deposits, cut sheets)

### Takeaway
Custom butcher orders are a recognized pain point. GrazeCart markets several features for them: work orders, deposit-then-final pricing on hanging weight, catch-weight inventory, and customer status updates. Many farms still use generic form tools for cut sheets and deposits, and Shopify add-ons fill part of the gap.

### Cited Findings
- GrazeCart describes:
  - work-order management (animal tag, estimated weight, cutting instructions, processor, pickup timing)
  - deposit calculated on estimated weight, recalculated on actual hanging weight, including processing fees
  - catch-weight inventory, a customer status portal and bulk delay notifications
  - The page does not describe a structured cut-sheet builder.
  — [GrazeCart blog](https://www.grazecart.com/blog/custom-butcher-orders)
- Pain points named:
  - specs lost in handwritten notes, spreadsheets and emails
  - sticker shock when the final weight is known
  - disputes at pickup
  - generic POS can't handle the complexity
  — [same](https://www.grazecart.com/blog/custom-butcher-orders)
- Farms use Jotform for beef order/deposit forms and custom cutting instructions (multiple public forms found). — e.g., [Jotform beef share cutting instructions](https://form.jotform.com/230925049127152)
- A Shopify app "CutSheetPro" exists for cut sheets. — [Shopify App Store](https://apps.shopify.com/cutsheetpro)
- Barn2Door and Local Line publish hanging-weight and beef-selling guidance. — [Barn2Door](https://barn2door.com/blog-all/beef-hanging-weight); [Local Line](https://www.localline.co/blog/how-to-sell-beef)

### Inferences
- **Opportunity:**
  - processor-side integration: sending cut sheets directly to USDA/custom-exempt processors and receiving hanging weights back electronically
  - a shared processor-scheduling marketplace (slaughter slot booking is a known bottleneck, unverified here)
- I found no platform that connects to processor systems.

### Gaps
- No source was found quantifying processor-scheduling pain, or on processor-side software integrations.

## Q7. Institutional procurement & federal program volatility (LFPA / LFS)

### Takeaway
In March 2025, USDA AMS terminated the LFPA25 and Local Food for Schools (and Child Care) cooperative agreements. Press reports put the total at more than $1B nationally. This hit hubs that relied on these channels. Software that helps hubs diversify buyers and manage institutional bids, contracts and compliance reporting fits a real need.

### Cited Findings
- Vermont received termination notices March 7, 2025 for LFPA25 ($498,027) and LFSCC ($1,222,076). The notices said the agreements "no longer effectuate agency priorities." Over 120 Vermont farms took part in 2022–2024. Active LFPA Plus projects were not affected. — [Vermont Agency of Agriculture](https://agriculture.vermont.gov/agency-agriculture-food-markets-news/usda-funding-local-food-purchasing-programs-terminated)
- Press reported "more than $1B" halted for local food banks and schools. — [Yahoo/AP syndication](https://www.yahoo.com/news/usda-halts-more-1b-funding-163553850.html) (aggregator; the national figure was not verified against a USDA primary source)
- The 2025 National Food Hub Survey highlights increased sales to schools and high dependence on grants. — [MSU CRFS](https://www.canr.msu.edu/resources/2025-national-food-hub-survey-executive-summary)

### Inferences
- **Opportunity:**
  - institutional-buyer tooling: bid/RFP response, USDA Foods/Buy American documentation, geographic preference reporting for school food authorities, and multi-year forward contracts
  - funder-ready impact reporting, to help hubs replace lost federal dollars with state or philanthropic grants

### Gaps
- No current (late 2026) source on whether any LFPA successor program exists was checked.

## Q8. Multilingual, low-literacy, low-bandwidth design (immigrant farmers)

### Takeaway
HCI research with Hmong farmers (2026) found that limited English and digital literacy restrict access to English-dominant platforms. Farmers rely on workarounds such as timestamped phone photos, hand-drawn maps and verbal reminders. Researchers recommend voice and photo input with multilingual prompts, and support for intergenerational help.

### Cited Findings
- Lu, Chen, Hwang & Shin (Univ. of Minnesota), PACM HCI/CSCW 2026 — [arXiv 2602.13119](https://arxiv.org/html/2602.13119v1):
  - Findings: Excel was hard without help; Google Maps was not precise enough; farmers used photos, sketches and verbal reminders.
  - Recommended inputs: voice, photo capture, map tagging, sketch recognition and multilingual prompts.
  - Recommended social design: intergenerational collaboration (youth translating and promoting) and shared tool access.
- USDA has published on language-access efforts for AAPI producers. — [USDA blog](https://www.usda.gov/about-usda/news/blog/bridging-language-barrier-asian-americans-and-pacific-islanders)

### Inferences
- **Opportunity:**
  - farmer-side apps with voice and photo listing (speak "20 bunches kale" in Hmong or Spanish → product listing)
  - a translated seller UI
  - delegated "family helper" accounts
- These suit hubs with large immigrant producer bases, for example Minnesota, Wisconsin and California hubs. I found no evidence that the incumbent vendors offer non-English seller interfaces (unverified).

### Gaps
- Spanish-speaking and Latino farmer-specific technology studies were not retrieved.
- Vendor language support was not verified.

## Additional candidate gaps NOT verified in this pass (for follow-up)
The following were in the brief but lack sources in these notes. Treat them as hypotheses only:
- Native shopper/farmer mobile apps and offline packing/harvest lists. Only GrownBy's iOS app was confirmed — [App Store](https://apps.apple.com/us/app/grownby/id1541472515).
- AI features: demand forecasting, auto product descriptions, SMS/WhatsApp chat ordering. No vendor evidence was gathered. The MSU study does confirm the underlying need for demand forecasting (Q1).
- Shared or cooperative delivery among farms, cold-chain monitoring, and driver apps. The need is confirmed (MSU study); vendor coverage is limited to Routific integration at LFM.
- Buy-now-pay-later or installment CSA payments, sliding-scale or pay-what-you-can pricing, and ACH for wholesale.
- Sales tax by jurisdiction and cottage-food rule handling; payroll/time tracking.
- Google Shopping/Maps/social commerce integrations; reviews, loyalty and referral programs.
- Data portability and lock-in: only indirect evidence (LFM paid data API, integration API "Coming Soon").
- The Open Food Network open-source/commons model and Harvie's customizable-share CSA model were not researched in this pass.
