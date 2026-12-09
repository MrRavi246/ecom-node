# Migration progress

## Current phase

- [x] Phase 0 — analysis and migration map
- [x] Phase 1 — scaffold, localhost-only introspection, and Prisma client generation complete
- [x] Phase 2 — auth and security foundation implemented; checkout handlers deferred to Phase 4
- [x] Phase 3 — storefront
- [x] Phase 4 — cart, checkout, and payments
- [ ] Phase 5 — account area and email implemented; Lorrigo shipping remains blocked pending a verified PHP contract
- [ ] Phase 6 — admin panel and CRM
- [ ] Phase 7 — quality and switch-over

## Files created

- `MIGRATION_MAP.md` — inventory and target mapping for all 155 PHP files, public/admin routes, helpers, templates, APIs, and services; proposed environment contract; 38 declared tables; and known uncertainties.
- `DB_CHANGES.sql` — manual review proposal only for an index suggested by the checked-in schema; not executed.
- `MIGRATION_PROGRESS.md` — this status file.
- Next.js 16 App Router / TypeScript scaffold, strict compiler settings, ESLint, Node 26.13.0 exact LTS pin in `.nvmrc` and a compatible Node 26.x `engines.node` range, and npm scripts.
- `package-lock.json` locks the dependency set; Next.js 16.5.1, Prisma 7.10.1, `@prisma/adapter-mariadb` 7.10.1, Zod 4.6.7, Auth.js v5 beta, bcryptjs, Nodemailer, Redis, Vitest, and Vite are installed. Prisma's transitive Effect dependency is pinned to patched 3.22.1.
- `.env.example` with names only; `.gitignore` ignores `.env*` and explicitly permits `.env.example`.
- `lib/env.ts` and `instrumentation.ts` for Zod validation at Node server startup; errors report variable names only, never values.
- `prisma/schema.prisma` contains 31 models introspected from the verified localhost database; no models were guessed.
- Prisma Client was generated at `generated/prisma` from the introspected schema.
- `proxy.ts` enforces HTTPS/security headers and global same-origin mutation checks; it applies nonce CSP only to private/dynamic routes and a no-nonce CSP to public/cacheable routes. GET/HEAD `.php` requests receive 301s; POST `/webhook.php` is not redirected.
- `lib/session-cookie.ts` defines secure cookie defaults; `services/payments/PaymentProvider.ts` defines a provider-neutral contract.
- Phase 4 adds signed cart/adjustment cookies, pricing/coupon/loyalty services, transactional order creation, Razorpay provider verification, cart/checkout pages and API routes, and focused unit tests.
- Phase 5 adds a paginated customer dashboard, owned invoice route, scoped address/wishlist/profile APIs, and a bearer-protected mail queue worker with leases, retries, and Nodemailer delivery. `MAIL_QUEUE_SECRET` is optional in development and required in production.
- `public/assets/css/style.min.css` and `public/admin/css/admin.css` are exact copies of the existing storefront/admin stylesheets and are linked globally from their layouts. Only the four local assets referenced by those stylesheets (one font and three animation images) were copied; no raw backup images or Tailwind CSS were added.
- Phase 2 adds customer/admin authentication routes, customer account forms, OTP and password-reset APIs, and protected profile/admin shells. Phase 3 ports storefront routes, and Phase 4 ports cart/checkout/payment behavior. CRM/admin work remains.

## Files ported

The authentication/security foundation and storefront are newly implemented in Next.js rather than copied wholesale from PHP. Phase 3 ports the home, shop, product, blog, recipe, cookbook, distributor, about, loyalty, and policy experiences, plus shared navigation/footer, customer reels, reviews, sitemap, robots, and `llms.txt`. Phase 4 ports cart, checkout, coupon, loyalty redemption, COD, and online-payment behavior. Phase 5 ports customer account management and Node-owned order-confirmation email delivery. Lorrigo and legacy PHP email templates remain unported pending verified contracts. Nothing inside `php/` was modified.

## Database and PHP safety

- `prisma db pull` connected only to the localhost MySQL host verified from `node/.env`; no production connection was made.
- `prisma db pull` updated only the local Prisma schema. No database migration, push, DDL, seeding, or data write was run.
- Nothing inside `php/` was modified.
- No secret values were printed, copied, or committed.
- The local `node/.env` was used only by Prisma and was not displayed. Its `DATABASE_URL` host was checked as localhost before running the pull.
- Prisma CLI 7.10.1 completed `prisma db pull` and `prisma generate`.

## Database comparison (localhost introspection)

- Expected tables from `MIGRATION_MAP.md`: 38.
- Models/tables introspected from the localhost database: 31.
- Introspected tables not present in the map: **none**.
- Tables in the map but absent from the introspected schema: `crm_business_details`, `crm_creator_details`, `crm_followups`, `crm_lead_activities`, `crm_lead_notes`, `crm_leads`, `crm_samples`.
- Columns Prisma could not map: **none reported**; the generated schema contains no `Unsupported(...)` fields.
- The seven missing CRM tables need confirmation against the intended local database before CRM migration. No database schema or data changes were performed.
- A read-only local query counted **0 users with non-bcrypt password values**. A real local `$2y$` hash passed the application's bcrypt-format and comparison-path check using a deliberately non-matching probe; no stored hash or password was printed or tested as a credential.
- Local `admin_users` password-format counts (no values inspected or printed): `$2y$` bcrypt: **1**; `$2a$`/`$2b$` bcrypt: **0**; other formats: **0**.
- The local `admin_users` role summary contained one `Super Admin`; roles are read from that table only. No account was seeded and no data was written.

## Excluded `/go/` route search

- A recursive scan of text files under `php/`, including templates, SQL dumps, and `.htaccess`, found no literal `/go/` string.
- The only route-style match is `php/.htaccess:5`, which contains a `go/` rewrite segment and `go.php` target. No shortcode route was ported.

## Phase 2 validation (at completion)

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test`: passed (5 test files, 16 focused tests covering bcrypt compatibility, token expiry/single-use, identity/IP rate limits, admin roles, CSP split, same-origin mutations, and `.php` redirects).
- `npm audit`: zero vulnerabilities after the Phase 2 test-runner dependency install.
- `npm run build`: passed; `/`, `/forbidden` remain statically prerendered while auth/profile/admin routes are request-time rendered.
- Local HTTP smoke check: `/` and `/login` returned 200 with no-nonce and nonce CSP respectively; GET `/product-details.php?id=17` returned 301 preserving the query; POST `/webhook.php` was not redirected (404 because no webhook handler is ported); cross-origin account POST returned 403.
- The available runtime is Node 26.11.0; `.nvmrc` pins Node 26.13.0 and `engines.node` accepts Node 26.x. Exact pinned-runtime validation remains pending.

## Phase 2 implementation

- Customer credentials login accepts only bcrypt hashes; `$2y$` hashes are normalized for bcrypt-compatible verification. Registration stores bcrypt hashes, sends six-digit email OTPs, and requires verification before login. Password-reset tokens are SHA-256 hashed in storage, expire after 60 minutes, and are claimed once within a transaction.
- Customer APIs and Auth.js mutation handlers validate same-origin requests. The proxy also rejects cross-origin POST/PUT/DELETE requests, except the exact legacy `/webhook.php` path; any future webhook route must be signed and fail closed. Redirect callbacks are restricted to local paths.
- Auth.js supports customer credentials and optional Google OAuth. Admin credentials are looked up only by username in `admin_users`; the role is checked from that table on protected admin routes. `getAuthorizedAdmin` is the route-handler guard for future admin APIs. No admin account is seeded.
- Login, registration, OTP, password-reset, and checkout rate-limit policies are defined. Production uses Redis and fails closed if it is unavailable or unconfigured; development uses an in-memory limiter. When `TRUST_PROXY=true`, requests also get a separate client-IP bucket. Phase 4 checkout and payment-verification handlers apply the checkout policy.
- Development OTP/reset email output goes to the console only. Production SMTP is configured through validated environment variables; queued delivery remains deferred to Phase 5.
- Admin CRM features are not included pending confirmation of the seven absent `crm_*` tables.

## Phase 3 — storefront completed

- Home (`php/index.php`), shop (`php/shop.php`), product details (`php/product-details.php`), blog listing/details (`php/blog.php`, `php/blog-details.php`), recipes, the `PureEra-CookBook` bundle, distributors, about, loyalty, and the four policy pages are now routed in the App Router. Shared navigation, footer, preloader, and customer-reel UI are in `components/storefront/`.
- The existing `style.min.css` remains the global storefront stylesheet; `admin.css` remains in the admin layout. Local font assets use `font-display: swap`. No Tailwind CSS was added.
- The database has **6 products**, below the ~200 threshold. `/shop` uses a cached lightweight catalog query selecting card fields only; filtering/search/sort happens client-side. It is statically prerendered with a two-minute revalidation.
- No products `slug` column exists in the introspected schema. Product pages use cached `/product/[id]`; `generateStaticParams` builds the six IDs. `/product-details?id=N` permanently redirects to `/product/N`.
- Product detail data batches product, variants, and review summary; reviews are paginated. Submission requires login and Zod validation. The PHP review handler does not enforce one review per user/product, so the migration does not add that restriction.
- Customer reels are read in a batched query. Blog HTML is sanitized with an allowlist before rendering. Images use `next/image`; the custom Sharp-backed `/media/...` route serves optimized AVIF/WebP from copied public assets or `UPLOAD_DIR`, with containment checks and the raw-backup path blocked. Existing PHP image paths remain valid; no `assets/images_raw_backup` content was copied.
- Ten distinct database-referenced product, variant, and published-blog image paths were checked: none exceed 300 KiB; `assets/images/hero img/10.webp` is missing from the active asset tree. The 31 oversized image assets present under `node/public` are listed below. Cookbook images are included in that count.
- `/go/{shortcode}` and refund email templates remain excluded; no `/go/` text reference was found in the prior recursive PHP scan. `coming-soon` was not linked from the reviewed storefront and was not ported. CRM remains deferred pending confirmation of the seven absent CRM tables.

### Sitemap and SEO parity

- PHP `sitemap.php` emits **9 core URLs** in this order: `/`, `/shop`, `/blog`, `/about`, `/loyalty`, `/shipping-policy`, `/refund-policy`, `/privacy-policy`, `/terms-conditions`, with daily/monthly frequencies and priorities 1.0, 0.9, 0.9, 0.8, 0.7, then 0.5 for each policy.
- PHP lists products ordered by ascending ID at `/product-details?id={id}`, with `lastmod=updated_at`, then `created_at`, then current time; weekly frequency and priority 0.85. Node uses canonical `/product/{id}` URLs and the same ordering, date fallback, frequency, and priority; the old product URL is a permanent redirect.
- PHP lists published blogs ordered by descending ID at `/blog/{urlencode(slug)}`, with `lastmod=updated_at`, then `published_at`, then `created_at`, then current time; monthly frequency and priority 0.75. Node uses the same ordering/date fallback/frequency/priority and `encodeURIComponent`; space-containing or otherwise unusual slugs could differ from PHP's form-style `urlencode` and were not present in the generated path samples.
- Home title, description, canonical, Organization schema, and WebSite schema match PHP. Base shop title/description/canonical and CollectionPage/ItemList schema match; shop-category/search/tag-specific SEO is intentionally not server-rendered so the six-item shop remains statically cacheable and client-filtered.
- Product title and generated description follow PHP for populated descriptions. The empty-description fallback differs (`&` in PHP versus `and` in Node). Canonical and schema URLs intentionally change to `/product/{id}`. Node currently emits `og:type=website` rather than PHP's `product`; PHP includes up to five individual Review objects in Product JSON-LD, while Node currently preserves aggregate rating but omits those Review objects.
- Blog listing title/description/canonical behavior follows PHP, including `+` query encoding for categories. Blog detail title/description/canonical values match when the database supplies metadata; fallback excerpt normalization/truncation differs (PHP byte substring vs Node whitespace normalization and Unicode code-point truncation). Node adds BlogPosting JSON-LD; PHP's blog detail source has no BlogPosting JSON-LD. Static policy/about page title, description, and canonical values were aligned. About/Loyalty Open Graph image URLs were aligned to PHP's configured hero image.
- Filtered shop metadata remains the main SEO parity gap due the explicit cacheability requirement. Product Open Graph type and individual review JSON-LD are also known differences; no PHP category metadata has been guessed.

### Images larger than 300 KiB

Sizes are rounded KiB from the copied `node/public` assets. Paths are relative to `node/public`.

Standalone storefront images:

- `assets/images/hero img/pizza-blend.webp` — 828 KiB
- `assets/images/hero img/peri-peri.webp` — 816 KiB (conditional homepage showcase; not rendered for the current six-product catalog)
- `assets/images/loyalty_hero.png` — 796 KiB
- `assets/images/hero img/sab-ka-bap.webp` — 760 KiB
- `assets/images/hero img/12.webp` — 424 KiB (not referenced by the migrated components)
- `assets/images/hero_img/team.webp` — 332 KiB
- `assets/images/hero img/13.webp` — 404 KiB (not referenced by the migrated components)
- `assets/images/about us/bringing-purity-to-every-kitchen.webp` — 320 KiB

Cookbook images:

- `PureEra-CookBook/assets/icons/indian-cuisine.png` — 904 KiB
- `PureEra-CookBook/assets/icons/mexican.png` — 436 KiB
- `PureEra-CookBook/assets/icons/indian-street-food.png` — 416 KiB
- `PureEra-CookBook/assets/icons/seasoning.png` — 408 KiB
- `PureEra-CookBook/assets/icons/healthy-meals.png` — 408 KiB
- `PureEra-CookBook/assets/icons/indo-chinese.png` — 384 KiB
- `PureEra-CookBook/assets/icons/cafe.png` — 328 KiB
- `PureEra-CookBook/assets/icons/italian.png` — 312 KiB
- `PureEra-CookBook/recipes/Italian/BruschettaHerbTopping/2.webp` — 388 KiB
- `PureEra-CookBook/recipes/Italian/ItalianVegRiceSkillet/2.webp` — 356 KiB
- `PureEra-CookBook/recipes/Italian/CapreseSaladHerbDressing/2.webp` — 344 KiB
- `PureEra-CookBook/recipes/HealthyMeals/ProteinPackedQuinoaSalad/2.webp` — 340 KiB
- `PureEra-CookBook/recipes/HealthyMeals/RainbowVegSalad/2.webp` — 336 KiB
- `PureEra-CookBook/recipes/HealthyMeals/SproutsPowerSalad/2.webp` — 332 KiB
- `PureEra-CookBook/recipes/Italian/ZucchiniParmesanBake/2.webp` — 328 KiB
- `PureEra-CookBook/recipes/StreetFood/SevPuri/2.webp` — 320 KiB
- `PureEra-CookBook/recipes/Seasonings/RoastedPotatoSprinkle/2.webp` — 316 KiB
- `PureEra-CookBook/recipes/StreetFood/PeriPeriFrenchFries/2.webp` — 312 KiB
- `PureEra-CookBook/recipes/Seasonings/GarlicHerbButter/2.webp` — 308 KiB
- `PureEra-CookBook/recipes/Seasonings/SaladSeasoningMix/2.webp` — 304 KiB
- `PureEra-CookBook/recipes/Seasonings/PeriPeriSpiceMixPopcorn/2.webp` — 304 KiB
- `PureEra-CookBook/recipes/Italian/HerbCheeseFocaccia/2.webp` — 304 KiB
- `PureEra-CookBook/recipes/HealthyMeals/CrunchyAsianSlaw/2.webp` — 304 KiB

### Phase 3 validation and measurements

- Production build passed and generated **676 static paths**, including six product paths and 631 blog paths. Product/shop/home routes revalidate every two minutes; static informational routes revalidate daily.
- `npm run lint`, `npm run typecheck`, `npm test` (6 files, 21 tests), and `npm run test:e2e` (4 Playwright tests) passed. Smoke coverage includes home, shop, product, a blog post, sitemap, and legacy redirects. `npm audit` found zero vulnerabilities.
- Final Lighthouse mobile measurements against the production build on localhost: home **99**, 1,142,485 bytes (about 1,116 KiB), LCP 1.84 s, CLS 0, TBT 58 ms; shop **100**, 557,165 bytes (about 544 KiB), LCP 0.83 s, CLS 0.0017, TBT 24 ms; product **98**, 498,921 bytes (about 487 KiB), LCP 2.31 s, CLS 0.00033, TBT 22 ms. A first home run was an outlier (score 66 from a 3.84 s unattributed long task); repeated runs scored 99–100, so Lighthouse home score has some local-run variance.
- No workspace or `node/` Git repository exists, so no commit was made; Git initialization remains with the user.

## Phase 1 prerequisites confirmed

- **POST `/webhook.php` is NOT redirected. GET/HEAD to `.php` URLs get the 301**, preserving query strings. Tests cover both safe redirects and the webhook exception.
- At Phase 1 completion, `/product/[id]` was only reserved; Phase 3 has since implemented the cached route and permanent redirect.
- `/go/{shortcode}` and both refund email templates remain excluded until confirmed by the user.
- Payment integrations must implement `PaymentProvider`; no gateway implementation is included in Phase 1.
- CSP is split: private routes (`/checkout`, `/cart`, `/profile`, auth pages, `/order-success`, and `/admin`) use a nonce and dynamic rendering; public catalog/static routes use an allowlist CSP without a nonce so ISR remains possible. Trade-off: public pages cannot rely on inline scripts unless replaced with external scripts or CSP hashes; nonce-based rendering would disable full-page ISR/PPR.
- **Payment, SMTP, Lorrigo and Redis env vars are optional when `NODE_ENV=development` and required in production.** Google OAuth remains optional unless partially configured.
- `DB_CHANGES.sql` contains the suggested `reviews(product_id)` index, the PK-status note (none among the 31 introspected tables; absent CRM tables unverified), and a DML-only least-privilege app-user `GRANT`; it is a proposal and has not been executed.

## Known gaps / follow-up

- Confirm why the seven CRM tables in the PHP schema inventory are absent from the local database introspection; do not alter the database schema as part of this migration.
- The available runtime is Node 26.11.0 while `.nvmrc` pins Node 26.13.0; `engines.node` intentionally accepts the full 26.x major range.
- Product URL routing and blog list/detail routing are implemented. Confirm Razorpay webhook configuration before cutover and confirm CRM AJAX actions only after CRM tables are available.
- `.htaccess` references `/go/{shortcode}` through `go.php`, but no `go.php` exists in the PHP inventory.
- Confirm which of the duplicate template sets is active and whether runtime-injected analytics/chat widgets exist. Refund templates are intentionally not ported without confirmation.
- CRM admin routes and APIs are intentionally skipped until the user confirms the `crm_*` tables exist in the intended local database.
- Customer email OTP and reset messages use console output only in development; production uses configured SMTP. Node-owned order confirmations use the `mail_queue` worker; unrecognized PHP template rows are left untouched.
- Lorrigo shipment creation, status sync, API logging, and webhook are not ported. The delegated read-only contract inspection failed before returning evidence, so endpoint/payload/status semantics are explicitly unverified rather than guessed. Provide the required contract before this portion can be completed.
- No local account or admin data was changed by the compatibility checks; the local database was queried read-only.
- The workspace root has no Git repository; only `php/` is a nested repository. No project commit could be created without initializing a new repository.

## Risk to live site

No live-site or database writes were made. The PHP tree remains unchanged, and DB_CHANGES.sql remains proposal-only. Before cutover, configure the signed Razorpay webhook endpoint and validate all redirects and checkout/payment flows on staging.

## Phase 4 — cart, checkout, and payments completed

- Implemented cookie-signed cart state containing only product/variant IDs and quantities; server-side product/variant lookup recalculates all prices. Unknown variants, invalid cookies, and invalid cart mutations fail closed.
- Ported PHP behavior from `cart.php`, `cart-action.php`, and `checkout.php` into `/cart`, `/checkout`, cart/quote/adjustment APIs, and client components. The cart and checkout pages use the existing global CSS and show server-calculated coupon, shipping, COD, loyalty, and free-gift totals.
- Ported pricing rules from `includes/discount_helper.php`, coupon validation from `includes/coupon_helper.php`, free-gift eligibility from `includes/free_gift_helper.php`, and loyalty accounting from `includes/loyalty_helper.php`. Coupon mapping/limits and loyalty balances/redemptions are checked against database records; order creation recalculates inside a transaction.
- Ported order placement from `process_checkout.php` and `create_order.php`: COD and Razorpay orders, saved addresses, order items, coupon usage, loyalty ledger entries, free gift, and queued confirmation email are written transactionally. No database schema changes were made.
- Added `PaymentProvider`-backed Razorpay integration for the existing behavior in `config/razorpay.php`, `verify_payment.php`, `api/verify-payment.php`, and `webhook.php`. `/api/payments/verify`, `/verify_payment.php`, and signed `POST /webhook.php` verify callback/webhook signatures, fetch payment state from Razorpay, validate order association/captured status/INR/integer-paise amount, and perform an atomic conditional payment-state update. Duplicate callback/webhook processing is guarded by order-state checks.
- Public cart and checkout mutations require same-origin checks. Checkout and payment verification are rate-limited. Redirect targets returned to the checkout client are constrained to local paths. The checkout confirmation message is queued in `mail_queue`; SMTP is not sent inline.
- Payment remains behind the `PaymentProvider` interface for a future HDFC adapter. No HDFC integration is implemented.
- Existing `orders` schema does not contain PHP-referenced loyalty snapshot columns. Node records redemption and award data in the existing `loyalty_transactions` ledger instead; this does not add schema or modify the PHP site. `mail_queue` has no idempotency-key column; order-state transitions prevent duplicate confirmation enqueue on payment callback/webhook retries.
- No order was placed, no database mutation was run as a test, and no Razorpay/SMTP/Redis/Lorrigo request was made. The local `.env` database host was verified as local before production build generation.
- The production build passes using temporary placeholder environment values for required production integrations; these values were supplied only to the build process and were not saved. Build output shows cart/checkout/order-status user-specific content under dynamic Suspense boundaries; no user-specific data is included in the cached shell.
- Phase 4 validation: `npm run lint`, `npm run typecheck`, `npm test` (11 files, 30 tests), `npm run test:e2e` (4 storefront smoke tests), `npm audit` (0 vulnerabilities), and `npm run build` passed. Unit tests cover pricing, coupon rules, loyalty calculations, and captured-payment matching. Gateway callbacks/webhooks were not integration-tested against a live provider.
- The previous PHP form payloads sent directly to `process_checkout.php`, `create_order.php`, `verify_payment.php`, and `/api/verify-payment` are not preserved as API contracts; the migrated checkout UI calls `/api/checkout` and `/api/payments/verify` with validated JSON. The signed external Razorpay webhook URL `POST /webhook.php` is retained. External consumers of the old form payloads must be identified before cutover.
- Git status: neither the workspace root nor `node/` is a Git repository, so no commit was possible.

## Phase 5 — account and email partially implemented

- Replaced the profile placeholder with a customer dashboard for paginated order history/tracking, loyalty balances and transactions, wishlist, saved addresses, and profile/password settings. Account queries are scoped to the signed-in customer and use bounded/batched reads.
- Added same-origin POST/DELETE handlers for addresses and wishlist, and a same-origin profile update handler. Address default changes are transactional; deletes/additions are scoped by the authenticated user. Password changes require the current password and the existing bcrypt-compatible verifier; Google-only users cannot set a password through this form.
- Added an ownership-checked, noindex invoice page and a wishlist action to product details. Email changes remain unavailable because there is no verified email-change flow.
- Added an order-confirmation email renderer and a database-backed queue worker using the existing `mail_queue`/`mail_logs` tables. Claims use conditional status updates and a lease marker in existing fields to avoid reclaiming PHP-owned processing rows; failed deliveries use exponential retry delays. The scheduled endpoint is `POST /api/jobs/mail-queue` with a constant-time-checked bearer token. New Node jobs carry a queue version marker; legacy PHP queue rows and unsupported templates are not consumed.
- Queue processing is idempotent at the database-claim level, but SMTP is necessarily at-least-once: if a process crashes after SMTP accepts a message and before the queue row is marked sent, a retry may send a duplicate. The existing schema has no provider idempotency key; no schema change was made.
- Development mail is written to the console and never sent to real recipients. Production delivery uses validated Nodemailer SMTP settings. Refund/refunded templates remain excluded; other PHP template parity is unverified because their active contract was not returned by the failed read-only inspection.
- Lorrigo creation, AWB, status sync, shipment logs, admin actions, and signed webhook are not implemented. The exact PHP request/response and signature contracts remain unverified; no provider requests or database writes were made.
- No schema changes, migrations, seeds, checkout orders, or live integrations were exercised. `php/` remains unchanged.
- Validation: `npm run lint`, `npm run typecheck`, `npm test` (12 files, 32 tests), and a production `npm run build` with process-only placeholder configuration passed. Targeted coverage includes email HTML escaping and malformed/unsupported template rejection. No database or external provider calls were made for tests.
- Git status: the workspace root and `node/` are not Git repositories, so this phase could not be committed.
