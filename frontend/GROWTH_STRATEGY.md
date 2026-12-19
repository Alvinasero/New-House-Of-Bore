# House of Bore business growth and customer acquisition

**Purpose:** A practical, low-risk growth plan based on the current frontend. This is a strategy proposal, not evidence of customer research, sales, campaign results, or active marketing accounts. No account was created, no campaign was published, and no paid service was enabled.

## 1. Positioning and message

### Positioning proposal

Position House of Bore as a **considered, editorially curated wardrobe for everyday living**: clothing, footwear, and finishing pieces selected to make getting dressed feel straightforward and personal. The site already uses the line “A considered wardrobe for everyday living.” and the product mix/navigation supports this direction.

### Target customer hypothesis

Start with shoppers who want versatile, polished everyday pieces, clear product imagery and fit/size details, transparent prices, and reliable order/delivery information. A Kenya-first customer journey is a reasonable operating hypothesis because the frontend formats prices in KES and contains Kenyan county choices; confirm the actual sales geography, fulfilment coverage, audience, price tier, and customer needs with the owner before using this as an advertising claim or buying media.

Do not claim ethical sourcing, sustainability, local manufacture, premium material provenance, durability, or specific fit/quality standards unless the business can substantiate them.

### Identity and communication

- **Promise:** a thoughtfully selected wardrobe for repeat, everyday wear.
- **Personality:** calm, assured, warm, practical, and visually refined.
- **Tone:** concise and helpful; explain fit, materials, care, price, availability, delivery and returns plainly. Use editorial language in campaigns, then concrete language at purchase points.
- **Visual system:** retain the current cream, forest green and gold palette, editorial serif headlines, clear sans-serif product data, consistent image lighting/cropping, and generous whitespace.
- **Message examples:** “A considered wardrobe for everyday living.” / “Find the pieces that work with what you already wear.” Do not promise “timeless”, “sustainable”, or “premium quality” as a factual product attribute without evidence.

## 2. Website and integration audit

| Area | Current state | Recommended next step |
|---|---|---|
| Instagram and Facebook | No profile URLs or Meta pixel/catalog integration configured. `storeSettings.socialLinks` is empty. | Owner creates/authorizes the official profiles, confirms the approved domain and product data, then reviews Commerce Manager eligibility and supported country/checkout setup before connecting a catalog. Meta describes commerce setup as eligibility review, Commerce Manager/catalog, shop, domain verification and account review. No checkout-platform or country eligibility has been verified here. |
| TikTok | No account, pixel, Events API, or campaign tracking configured. | Begin organically with short try-on/styling/product-detail clips if the owner confirms audience fit. Add Pixel/Events API only after consent/privacy review, domain ownership, event mapping, deduplication, and owner authorization. TikTok's web data connections transmit website event data for measurement/optimization. |
| WhatsApp Business | The site has a WhatsApp CTA/deep-link path, but `whatsappNumber` is blank. No WhatsApp account or messaging API is configured. | If WhatsApp is an approved support/sales channel, owner provisions the Business app/profile, catalog and trained response owner; then supply the approved number and test the link. Use the Platform/Cloud API only if approved automation, support volume, staffing, templates, and provider costs justify it. |
| Google Business Profile | Not configured; storefront/service-area eligibility is unknown. | Use only if the business meets Google's in-person customer-contact eligibility. Online-only brands are ineligible for a Business Profile. Confirm actual shop/service-area operations and ownership before claim or verification. |
| Email marketing/newsletter | No subscription UI, email marketing provider, consent storage, or unsubscribe endpoint was found. | Select a provider only after owner approval, privacy/data-processing review, and confirmation of integration cost. The backend must store consent source/time, manage unsubscribe/suppression, and prevent transactional messages from being treated as marketing consent. |
| Promotions | Homepage campaign copy is static in `src/data/homepage.js`. The admin has a promotions module for discount rules; there is no banner/content manager or campaign CMS in this checkout. | Keep current homepage content owner-reviewed and version-controlled. A true campaign manager needs backend content schema, image approvals, schedule/timezone, preview, role permissions and rollback; do not imply the existing discount module does this. |
| Campaign landing pages | The current campaign banner links to `/shop`; no campaign-specific CMS/landing builder or campaign routes exist. | For a specific launch, define audience, approved creative, products, offer, dates and destination first. Build a landing route/content model only when repeat campaign needs justify it. Use stable, tested UTM links in social/email assets. |
| Product sharing | Product detail pages had no share action. | Added a share button using the device share sheet where available, with clipboard fallback and visible status feedback. It shares the current product URL/title only; it does not post to a social account or track a share. |

### Product SEO and discoverability

- Existing metadata utility sets title, description, canonical URL, Open Graph/Twitter metadata, and JSON-LD at runtime. Product structured data is emitted only for a non-demo item with returned inventory and price. It currently includes product/offer basics but not verified shipping/return policy data; add those fields only when authoritative backend data exists.
- Category alias paths `/categories/men`, `/categories/women`, `/categories/shoes`, and `/categories/accessories` now point canonical metadata to their `/men`, `/women`, `/shoes`, and `/accessories` equivalents.
- The sitemap script creates a small fixed public-route sitemap only when `VITE_SITE_URL` is set. At the time of this repository review, `VITE_SITE_URL` was unset, so build output skipped sitemap generation. `robots.txt` blocks account/admin/checkout/payment routes as expected; verify the live deployed `robots.txt` and sitemap after setting the approved HTTPS site URL.
- Sitemap generation does not discover product URLs from the API. Add product pages to the sitemap from an authoritative published-product feed or backend build step. Search Console ownership, property verification, sitemap submission and indexing reports have not been configured or inspected.
- React updates metadata client-side. Search/social crawlers may need prerendering or server-rendered product/category metadata for reliable per-URL previews. Confirm crawler rendering on the deployed host before deciding whether a rendering change is needed.
- Google documents product structured data and recommends a sitemap; merchant-listing eligibility requires accurate product data and search validation. Structured data never guarantees a rich result.

## 3. Retention and customer lifecycle

These are backend/provider work items, not features currently active in this frontend:

1. **Welcome email:** send only after explicit marketing opt-in; explain what subscribers receive, expected cadence, and unsubscribe path. Do not send just because someone created an account.
2. **Order confirmation and payment updates:** transactional messages should come from verified backend order/payment state. Reconcile payment with provider callbacks; a client redirect is not confirmation.
3. **Post-delivery follow-up:** request fit/product feedback after verified delivery; make marketing opt-in separate and optional.
4. **Recommendations:** use viewed/purchased product categories only with an approved purpose, consent/legal basis, retention limit, and opt-out. Start with simple editorial “style with” pairings before behavioral personalization.
5. **Abandoned cart:** cart contents currently persist in browser local storage; no server-side cart identity, consented recovery job, or recovery email was found. Do not send cart reminders without an approved consent and data-retention design.
6. **Loyalty:** first establish repeat-purchase baseline, margin, fulfilment capacity, and fraud/refund rules. Then pilot a simple opt-in benefit and measure incremental repeat rate and contribution margin before expanding.

## 4. Measurement plan

No web analytics or marketing attribution is configured. The admin dashboard's order/revenue reports are operational API data, not traffic-source or ad-campaign analytics. Avoid third-party tracking until the owner approves the provider and privacy/consent requirements.

If approved, define a minimal event dictionary before implementation:

| Event | Measure | Data minimization |
|---|---|---|
| `product_view` | Product interest by SKU/category | Product ID/category, campaign source, timestamp; no account identifiers by default. |
| `add_to_cart` | Product engagement | Product ID, quantity band and currency; no cart contents tied to identity unless expressly approved. |
| `checkout_started` | Checkout initiation | Anonymous session/campaign fields; no address/contact/payment fields. |
| `purchase` | Confirmed conversion and revenue | Send from backend only after verified order/payment state; deduplicate by non-public event key, omit payment credentials and customer PII. |
| `repeat_purchase` | Retention | Use an approved pseudonymous customer key and aggregation controls; define access/retention. |

Use consistent, lowercase campaign parameters: `utm_source`, `utm_medium`, `utm_campaign`, and optional `utm_content`. Example pattern only: `?utm_source=instagram&utm_medium=organic_social&utm_campaign=collection_name&utm_content=styling_reel`. Keep campaign names stable across link, content calendar, and report. Do not put names, email, phone, order IDs, or other personal information in URLs.

Report definitions (no baseline or target currently exists):

- Traffic by source/medium/campaign: consented sessions grouped by UTM/referrer.
- Product engagement: unique product views and add-to-cart rate per product/category.
- Checkout completion: confirmed paid orders divided by checkout starts; define treatment for pending, cancelled, refunded, and duplicate orders.
- Customer acquisition: first confirmed purchase by approved pseudonymous customer key, cost per acquisition only when spend is recorded.
- Repeat purchase: customers with a second confirmed purchase within the selected period divided by eligible first-time buyers.
- Revenue/best-sellers: use backend confirmed order data, net of agreed refunds/discounts, with currency and reporting period shown.

Set targets only after a clean baseline period and owner-approved margin/fulfilment capacity. No traffic, sales, conversion, retention, or campaign results are claimed in this plan.

## 5. Content system

### Content pillars

1. **Wear the piece:** outfit combinations, layering and occasion changes.
2. **Product detail:** fabric/finish close-ups, fit, sizing, movement, care and honest limitations.
3. **New arrivals/edits:** a small, cohesive selection linked to real live products and inventory.
4. **Brand story:** the considered everyday wardrobe and the people/decisions behind curation, only using approved facts.
5. **Customer service:** clear answers to real recurring questions about sizing, delivery, returns and payment.

### Repeatable weekly pilot

- One outfit/styling carousel or short video.
- One product detail/fit/care clip.
- One new-arrival or capsule-edit post when live inventory supports it.
- Stories for polls, FAQs, behind-the-scenes and restock notices only when staff can respond and claims are verified.

Treat this cadence as a four-week organic pilot, not an algorithm guarantee. Review saves, qualified product-link visits, add-to-cart and customer questions; continue or change the format based on observed results. Do not announce discounts or stock urgency without the owner/admin confirming the live offer and inventory.

### Photography checklist

- Use one consistent neutral/forest/cream visual direction and controlled lighting.
- For each live item, capture approved front, back, detail, texture, and on-body/fit views; keep crops consistent in listing grids.
- Include model size/height only with accurate, approved details. Show relevant fit variation and avoid retouching that misrepresents colour or construction.
- Compress responsive derivatives, preserve meaningful alt text, and use approved product image rights/credits.
- Keep campaign creative linked to the exact live products and remove expired offers from all channels.

## 6. 30/60/90-day sequence

### Days 1–30: foundations

- Owner approves positioning, sales geography, official contact details, delivery/returns claims, social profiles, and brand asset usage.
- Configure official social links and WhatsApp number after verification; test each from mobile and desktop.
- Set production `VITE_SITE_URL`, verify canonical domain/HTTPS, inspect live robots/sitemap, and prepare the product URL sitemap source.
- Create Google Search Console property and submit sitemap only through an owner-controlled verified account.
- Establish baseline definitions and an approved privacy/consent plan before adding analytics or newsletter tools.

### Days 31–60: organic pilot

- Run the four-week content pilot using live product imagery and tagged destination links.
- Prepare campaign-specific collection briefs and landing copy; publish only after owner review and live inventory/offer verification.
- Review top search queries/indexing and fix missing or inaccurate product/category content.
- Record support questions and use them to improve product fit, materials, delivery, and returns copy.

### Days 61–90: evaluate and decide

- Compare source traffic, product engagement, confirmed checkout completion, customer acquisition cost (only if spend exists), and repeat purchase against baseline.
- Assess which channels bring qualified product sessions and customer questions, not just impressions/followers.
- Decide whether to authorize email, catalog sync, pixel/Events API, campaign landing CMS, or loyalty work based on results, staff capacity, privacy review, and cost.
- Document experiments, spend (if any), decisions, and next test; do not infer causality from small or incomplete samples.

## 7. Owner decisions required

- Confirm target geography, customer segment, product price tier, and differentiators that can be substantiated.
- Supply the official Instagram, Facebook, TikTok, WhatsApp, customer-support email, and website URLs/phone details if these are to appear publicly.
- Name account owners and authorized staff; choose support response hours and escalation owner.
- Approve image rights, product photography, campaign calendar, offers, terms, and inventory sign-off process.
- Decide Google Business Profile eligibility based on in-person customer contact and actual operations.
- Approve any marketing provider, budget, data processing terms, consent design, retention and unsubscribe/deletion ownership.
- Confirm backend capabilities for newsletter consent, transactional email, product feeds, abandoned-cart eligibility, campaign content management, and analytics events.
- Provide Search Console ownership and approve verification method; then verify deployed canonical URLs, sitemap and indexing.

## References

- [Google Business Profile eligibility and ownership](https://support.google.com/business/answer/13763036)
- [Google Search Central product structured data](https://developers.google.com/search/docs/appearance/structured-data/product)
- [Google Search Console Sitemaps report](https://support.google.com/webmasters/answer/7451001)
- [Meta: enable shopping on Meta technologies](https://www.facebook.com/business/goals/enable-shopping-on-meta-technologies)
- [WhatsApp Business app](https://whatsappbusiness.com/products/business-app/)
- [TikTok web data connections](https://ads.tiktok.com/resources/help/article/get-started-pixel)
