# PureEra PHP → Next.js Migration Map

## Phase 0 scope and routing constraints

This is an inventory and target mapping; Phase 1 adds only the application foundation, not storefront/admin feature ports. When this Phase 0 inventory was created, no PHP source was changed and no database connection or schema command was made. Phase 1 later ran `prisma db pull` against the verified localhost database and generated 31 models; the database itself was not changed. The scan found 155 PHP files under `php/`; the `node/` directory had no prior migration files. The route behavior below is based on `php/.htaccess`, the PHP file inventory, and the earlier source audit; where exact behavior or live deployment state is not established, it is marked for confirmation.

The current rewrite rules redirect most external GET requests from `.php` to extensionless URLs, route `/blog/{slug}` to `blog-details.php`, and route `/sitemap.xml` to `sitemap.php`. The Node proxy issues a permanent 301 for GET/HEAD `.php` requests while preserving the query string; `/index.php` maps to `/`, and nested `index.php` maps to its directory. POST `/webhook.php` is explicitly not redirected; POST callbacks/actions must use a verified handler and canonical endpoint rather than relying on redirects.

Reserve (do not implement in Phase 1) a cached server route `/product/[id]`. In the storefront phase, permanently redirect `/product-details?id=N` to `/product/N`; legacy `/product-details.php?id=N` first loses the `.php` suffix through the global redirect. Do not port `/go/{shortcode}` or implement a shortcode route. Do not port either refund email template until the user confirms it is used.

## PHP file-by-file mapping

### Public pages and request handlers — 45 files

| Existing file | Next.js destination and behavior |
|---|---|
| `../php/about.php` | Server page `/about`; retain metadata and shared shell. |
| `../php/blog-details.php` | Server page `/blog/[slug]`; preserve `/blog/{slug}` and sanitize stored HTML. |
| `../php/blog.php` | Blog-list route alias to `/blog`; reconcile with `../php/blog/index.php` and preserve one canonical listing URL. |
| `../php/cart-action.php` | Replaced by `/api/cart`; accept product/variant ID and quantity only, then calculate prices server-side. |
| `../php/cart.php` | Server page `/cart`; recalculate totals from database data. |
| `../php/checkout.php` | Server page `/checkout`; saved-address, coupon, loyalty, gift, COD, and online-payment UI uses the shared checkout service. |
| `../php/coming-soon.php` | Server page `/coming-soon`; preserve only if still linked/required. |
| `../php/cookbook.php` | Server page `/cookbook`; link the existing cookbook assets without copying raw backups. |
| `../php/create_order.php` | Replaced in the migrated UI by `/api/checkout`; legacy PHP form payloads are not a supported Node API contract. |
| `../php/forgot-password.php` | Server page `/forgot-password`. |
| `../php/google-callback.php` | Auth.js callback compatibility handler; its legacy `.php` URL permanently redirects to the extensionless equivalent. Update the Google provider callback URL before cutover. |
| `../php/google-login.php` | Auth.js Google sign-in entry/compatibility route. |
| `../php/index.php` | Home server page `/`. |
| `../php/login.php` | Server page `/login`; Auth.js credentials flow. |
| `../php/logout.php` | Auth.js sign-out compatibility route. |
| `../php/loyalty.php` | Server page `/loyalty` or account loyalty tab; preserve the observed current URL. |
| `../php/order-success.php` | Server page `/order-success`; verify order ownership before showing details. |
| `../php/privacy-policy.php` | Static/server page `/privacy-policy`. |
| `../php/process_address.php` | Implemented as same-origin POST/DELETE mutations under `/api/profile/addresses`; customer ownership is enforced. |
| `../php/process_checkout.php` | Replaced in the migrated UI by `/api/checkout`; COD/order placement uses the shared server-side pricing/order transaction. |
| `../php/process_distributor.php` | Route handler for distributor application/contact submission. |
| `../php/process_forgot_password.php` | Route handler for reset initiation; rate-limit and use generic responses. |
| `../php/process_login.php` | Auth.js credentials sign-in compatibility endpoint; accept only verified hashes, never plaintext. |
| `../php/process_profile_update.php` | Implemented as same-origin POST `/api/account/profile`; profile updates and current-password-verified password changes are supported. Email changes remain unavailable pending a re-verification flow. |
| `../php/process_register.php` | Route handler for registration; validate with Zod and create a pending verification flow. |
| `../php/process_resend_otp.php` | Route handler for OTP resend with expiry and rate limits. |
| `../php/process_reset_password.php` | Route handler for reset completion; single-use token and hash new password. |
| `../php/process_review.php` | Route handler for review submission; validate product/order/user association. |
| `../php/process_verify_otp.php` | Route handler for OTP verification. |
| `../php/process_wishlist.php` | Implemented as same-origin POST/DELETE `/api/profile/wishlist`; rows are scoped to the customer and products are resolved from the database. |
| `../php/product-details.php` | Cached server route `/product/[id]`; permanently redirect `/product-details?id=N` to `/product/N`. |
| `../php/product.php` | Legacy `.php` URL permanently redirects to the extensionless equivalent; then route/redirect to `/product/[id]` only after query parameter semantics are confirmed. |
| `../php/profile.php` | Implemented as the paginated, customer-only `/profile` dashboard with orders/tracking, loyalty, wishlist, addresses, settings, and owned invoice links. |
| `../php/refund-policy.php` | Static/server page `/refund-policy`. |
| `../php/register.php` | Server page `/register`. |
| `../php/reset-password.php` | Server page `/reset-password`. |
| `../php/setup_crm_db.php` | Do not port as a web endpoint or run. Retain only as read-only schema reference; Prisma introspection is the permitted database operation. |
| `../php/setup_db.php` | Do not port as a web endpoint or run. Retain only as read-only schema reference; no DDL/seeding in migration. |
| `../php/shipping-policy.php` | Static/server page `/shipping-policy`. |
| `../php/shop.php` | Server page `/shop`; use SQL pagination/filtering, not full-catalog loading. |
| `../php/sitemap.php` | Dynamic Next metadata route `/sitemap.xml`; keep current sitemap URL and product/blog URL formats. |
| `../php/terms-conditions.php` | Static/server page `/terms-conditions`. |
| `../php/verify-otp.php` | Server page `/verify-otp`. |
| `../php/verify_payment.php` | POST `/verify_payment.php` delegates to `/api/payments/verify`; the Node callback accepts the canonical Razorpay JSON fields. The old PHP form payload with extra fields is not a supported contract. GET/HEAD legacy `.php` requests receive the 301. |
| `../php/webhook.php` | Signed Razorpay webhook at POST `/webhook.php`; GET/HEAD legacy `.php` requests receive the 301. Verify signature and process captured/failed events idempotently. |

### Admin and CRM — 42 files

| Existing file(s) | Next.js destination and behavior |
|---|---|
| `../php/admin/index.php` | Protected admin dashboard `/admin`. |
| `../php/admin/login.php`, `../php/admin/logout.php` | Admin Auth.js sign-in/out routes; authorization must come from `admin_users` and role data. |
| `../php/admin/config.php` | Replace with shared server-side admin authorization helpers/middleware; never expose as a page. |
| `../php/admin/includes/sidebar.php` | Shared admin navigation component with role-aware links. |
| `../php/admin/products.php`, `../php/admin/product-add.php`, `../php/admin/product-edit.php`, `../php/admin/product-delete.php` | Paginated product/variant pages and protected mutation handlers; secure image upload service. |
| `../php/admin/orders.php`, `../php/admin/order-details.php` | Paginated order list and protected order detail/actions; use shared order/payment services. |
| `../php/admin/users.php`, `../php/admin/user-delete.php` | Paginated user list and protected user mutation route. |
| `../php/admin/coupons.php`, `../php/admin/coupon-add.php`, `../php/admin/coupon-edit.php`, `../php/admin/coupon-view.php`, `../php/admin/coupon-action.php` | Coupon pages and route handlers; port mapping, exclusions, usage limits, and batching. |
| `../php/admin/blogs.php`, `../php/admin/blog-add.php`, `../php/admin/blog-edit.php`, `../php/admin/blog-action.php` | Blog list/editor/actions; sanitize allowed HTML and enforce editor roles. |
| `../php/admin/distributors.php`, `../php/admin/distributor-action.php` | Paginated distributor page and protected mutation handler. |
| `../php/admin/loyalty.php` | Loyalty settings/admin page backed by existing loyalty tables. |
| `../php/admin/lorrigo-action.php` | Not implemented yet; port depends on a verified Lorrigo PHP request/response contract. CRM remains separately deferred until table confirmation. |
| `../php/admin/password-reset-logs.php` | Protected admin audit/read page; ensure tokens or sensitive fields are never rendered. |
| `../php/admin/email-manager.php`, `../php/admin/email-manager/index.php` | Protected mail queue/log UI. |
| `../php/admin/email-manager/process-queue.php` | Node-owned order-confirmation jobs are processed by bearer-protected `POST /api/jobs/mail-queue`; legacy PHP templates/rows are not consumed until their contract is verified. |
| `../php/admin/crm/index.php`, `../php/admin/crm/leads.php`, `../php/admin/crm/lead.php`, `../php/admin/crm/lead-add.php`, `../php/admin/crm/lead-edit.php` | CRM dashboard and lead list/detail/create/edit server pages with pagination and permissions. |
| `../php/admin/crm/customers.php`, `../php/admin/crm/followups.php`, `../php/admin/crm/reports.php`, `../php/admin/crm/samples.php` | CRM customer, follow-up, reporting, and sample pages; preserve existing workflow semantics. |
| `../php/admin/crm/ajax_handler.php` | Replace with authenticated, validated CRM route handlers; enumerate each AJAX action before porting. |
| `../php/admin/crm/includes/crm_helper.php` | CRM service/repository helpers; no direct page rendering. |
| `../php/admin/setup_admin.php` | Do not deploy/run. Admin bootstrap must not seed a default account or expose setup behavior. |

### Mail/status templates — 32 files

| Existing file(s) | Next.js destination and behavior |
|---|---|
| `../php/templates/admin-new-order.php`, `../php/templates/cancelled.php`, `../php/templates/delivered.php`, `../php/templates/forgot-password.php`, `../php/templates/layout.php`, `../php/templates/order-confirmed.php`, `../php/templates/order-packed.php`, `../php/templates/order-placed.php`, `../php/templates/order-processing.php`, `../php/templates/order-shipped.php`, `../php/templates/out-for-delivery.php`, `../php/templates/payment-failed.php`, `../php/templates/payment-success.php`, `../php/templates/verify-email.php`, `../php/templates/welcome.php` | Legacy template parity is unverified. Node currently renders only its versioned `order-confirmation` queue template; compare both PHP directories before porting other templates. |
| `../php/templates/email/admin-new-order.php`, `../php/templates/email/cancelled.php`, `../php/templates/email/delivered.php`, `../php/templates/email/forgot-password.php`, `../php/templates/email/layout.php`, `../php/templates/email/order-confirmed.php`, `../php/templates/email/order-packed.php`, `../php/templates/email/order-placed.php`, `../php/templates/email/order-processing.php`, `../php/templates/email/order-shipped.php`, `../php/templates/email/out-for-delivery.php`, `../php/templates/email/payment-failed.php`, `../php/templates/email/payment-success.php`, `../php/templates/email/verify-email.php`, `../php/templates/email/welcome.php` | Legacy template parity is unverified; PHP queue rows and unsupported templates are left untouched by the Node worker. |
| `../php/templates/refunded.php`, `../php/templates/email/refunded.php` | Explicitly excluded from porting until the user confirms that refund email is in use. |

### Shared includes/helpers — 15 files

| Existing file(s) | Next.js destination and behavior |
|---|---|
| `../php/includes/navbar.php`, `../php/includes/footer.php`, `../php/includes/preloader.php` | Shared storefront components; retain navigation, responsive behavior, and page shell. |
| `../php/includes/critical_css.php` | Port critical styles into the existing stylesheet/layout; avoid runtime PHP CSS emission. |
| `../php/includes/customer_reels.php` | Server component plus batched repository query; do not issue a query per reel. |
| `../php/includes/coupon_helper.php`, `../php/includes/discount_helper.php`, `../php/includes/free_gift_helper.php` | Tested coupon/pricing/free-gift services; use only authoritative database inputs. |
| `../php/includes/loyalty_helper.php` | Loyalty service with transactional redemption and ledger updates. |
| `../php/includes/image_helper.php` | Upload/storage service using MIME detection, image decode, limits, random names, and WebP conversion. |
| `../php/includes/otp_helper.php`, `../php/includes/password_reset_helper.php`, `../php/includes/email_templates/password_reset_template.php` | Auth services and email template; enforce expiry, one-time use, throttling, and queue delivery. |
| `../php/includes/performance_helper.php` | Replace with Next.js cache/revalidation and response-header configuration; do not port PHP output buffering. |
| `../php/includes/seo_helper.php` | Shared metadata and JSON-LD utilities; preserve canonical URLs and current SEO output. |

### Config, mail classes, APIs, shipping services, and blog entry — 21 files

| Existing file(s) | Next.js destination and behavior |
|---|---|
| `../php/config/database.php`, `../php/config/db.php` | Replace with Prisma client/repository access; never copy credential literals. |
| `../php/config/google.php` | Auth.js Google provider using environment variables and callback compatibility. |
| `../php/config/lorrigo.php` | Validated Lorrigo environment/config module; do not copy source values. |
| `../php/config/mail.php` | Validated Nodemailer config from environment; queue sends instead of request-time SMTP. |
| `../php/config/rate_limit.php` | Rate-limit adapter (Redis optional; safe local fallback must not be used in production). |
| `../php/config/razorpay.php` | Razorpay implementation of the `PaymentProvider` interface; keep payment logic provider-agnostic so another gateway can be added. |
| `../php/config/security.php` | Next.js middleware/security utilities: headers, CSRF/origin checks, safe cookies, and validated local redirects. |
| `../php/app/Mail/Mail.php`, `../php/app/Mail/MailService.php` | Nodemailer-backed email service and provider configuration. |
| `../php/app/Mail/MailLogger.php` | Repository/service over existing `mail_logs`; redact personal/sensitive data. |
| `../php/app/Mail/MailQueue.php` | Queue adapter over existing `mail_queue`; idempotent jobs and retry policy. |
| `../php/app/Mail/MailTemplate.php` | Email template rendering service under `emails/`. |
| `../php/api/create-order.php` | Replaced in the migrated UI by `/api/checkout`; legacy PHP form payloads are not a supported Node API contract. |
| `../php/api/slides.php` | Read-only route handler for the current slide payload; verify consumers and response shape. |
| `../php/api/verify-payment.php` | The migrated UI uses `/api/payments/verify`; the prior `/api/verify-payment` form-data contract is not retained. Confirm external callers before cutover. |
| `../php/api/webhooks/lorrigo.php` | Not implemented; signed header name, canonical payload, event fields, and signature format remain unverified. Do not accept unsigned callbacks or query-string secrets. |
| `../php/services/Lorrigo/LorrigoClient.php`, `../php/services/Lorrigo/LorrigoLogger.php`, `../php/services/Lorrigo/LorrigoShipmentService.php` | Not implemented; service and status mapping are blocked pending a verified PHP/provider contract. |
| `../php/blog/index.php` | Blog listing route `/blog/`; consolidate with `../php/blog.php` after confirming directory-index behavior. |

## Non-PHP resources to preserve or review

- `php/.htaccess`: source of current extensionless, blog-slug, sitemap, compression, cache, and header behavior. Node `proxy.ts` issues 301 redirects from legacy `.php` URLs. Do not copy the permissive CSP unchanged.
- `php/robots.txt`, `php/sitemap.php`, `php/sitemap.xml`, and `php/llms.txt`: preserve crawl rules, sitemap endpoint, and text index. Confirm whether the checked-in sitemap XML is stale because `.htaccess` rewrites the URL to PHP.
- `php/assets/css/style.min.css` and `php/admin/css/admin.css`: keep as global storefront/admin CSS for now; Phase 1 serves exact copies from `public/assets/css/style.min.css` and `public/admin/css/admin.css`, preserving their relative asset URLs. The four local assets directly referenced by these stylesheets are copied into matching `public/` paths. Do not introduce Tailwind. Port JS only where it implements current behavior.
- `php/PureEra-CookBook/index.html`, `recipe-documents.html`, `data.js`, `script.js`, `recipe-documents.js`, `style.css`, and `recipe-documents.css`: port cookbook/recipe views and data; keep current document links and asset paths.
- `php/assets/images/`, `php/assets/videos/`, and cookbook assets: serve existing paths through the configured asset/upload directory. Do not copy `php/assets/images_raw_backup/` into `node/`.
- SQL backup files under `php/database/backups/` are not application migrations and must not be imported or served by the new app.
- `php/.htaccess` references missing `go.php` for `/go/{shortcode}`. Per instruction, do not port or implement this route.
- No first-party chatbot implementation was found in the source audit. Any externally injected widget/analytics is unverified.

## Database tables found

These are the 38 declared application tables found in checked-in PHP setup/schema code. Phase 1 introspected 31 models from the verified localhost database; no additional tables were reported, and the seven CRM tables listed below were absent from the introspected schema.

| Domain | Existing tables |
|---|---|
| Catalog | `products`, `product_variants`, `reviews` |
| Accounts/auth | `users`, `user_addresses`, `email_verifications`, `password_resets`, `password_reset_logs`, `wishlist` |
| Orders/payments/shipping | `orders`, `order_items`, `payment_logs`, `lorrigo_shipments`, `lorrigo_api_logs` |
| Coupons | `coupons`, `coupon_categories`, `coupon_customers`, `coupon_excluded_categories`, `coupon_excluded_products`, `coupon_products`, `coupon_usage` |
| Loyalty | `customer_loyalty`, `loyalty_settings`, `loyalty_tiers`, `loyalty_transactions` |
| Content/operations | `blogs`, `distributors`, `mail_settings`, `mail_queue`, `mail_logs` |
| Admin | `admin_users` |
| CRM | `crm_leads`, `crm_creator_details`, `crm_business_details`, `crm_samples`, `crm_followups`, `crm_lead_activities`, `crm_lead_notes` |

No database schema, data, or table changes were made. `prisma db pull` updated only the local Prisma schema. Do not run setup scripts, seeders, `migrate`, or `db push`.

## Environment-variable contract for the new app

The existing PHP source explicitly references `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`; database, Razorpay, SMTP, and Lorrigo config values are not consistently environment-backed. Phase 1 must externalize them. Names below are proposed names only; no values are included.

| Purpose | Proposed variable names | Requirement |
|---|---|---|
| App/runtime | `NODE_ENV`, `APP_URL`, `PORT`, `AUTH_SECRET` | Required in deployed environments; `PORT` may be supplied by the host. |
| MySQL | `DATABASE_URL` | Required; points at the existing database. Keep credentials out of source and logs. |
| Google OAuth | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Required when Google login is enabled; callback must match the provider configuration. |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Required for online payments/webhooks; fail startup or disable online checkout if missing. |
| SMTP and mail worker | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_ENCRYPTION`, `SMTP_FROM_ADDRESS`, `SMTP_FROM_NAME`, `MAIL_QUEUE_SECRET` | Optional in development and required in production; development sends only to console. The worker endpoint requires a bearer secret. |
| Lorrigo | `LORRIGO_BASE_URL`, `LORRIGO_API_EMAIL`, `LORRIGO_API_PASSWORD`, `LORRIGO_API_TOKEN`, `LORRIGO_WEBHOOK_SECRET`, `LORRIGO_PICKUP_NAME`, `LORRIGO_PICKUP_ADDRESS`, `LORRIGO_PICKUP_CITY`, `LORRIGO_PICKUP_STATE`, `LORRIGO_PICKUP_PINCODE`, `LORRIGO_PICKUP_PHONE`, `LORRIGO_DEFAULT_LENGTH`, `LORRIGO_DEFAULT_WIDTH`, `LORRIGO_DEFAULT_HEIGHT`, `LORRIGO_DEFAULT_WEIGHT`, `LORRIGO_CONNECT_TIMEOUT`, `LORRIGO_REQUEST_TIMEOUT` | Required only when shipping integration is enabled; confirm the provider's alternative credential fields and operational defaults before implementation. |
| Files/cache/proxy | `UPLOAD_DIR`, `REDIS_URL`, `TRUST_PROXY` | `UPLOAD_DIR` must keep current database image paths resolvable; Redis is optional in development and required in production; set `TRUST_PROXY=true` only behind a proxy that overwrites forwarded headers. |

Payment, SMTP, Lorrigo, and Redis settings are optional when `NODE_ENV=development` and required in production. `MAIL_QUEUE_SECRET` is optional in development and required in production. Provider integrations remain behind service interfaces; the payment implementation must continue to use `PaymentProvider` so an HDFC adapter can be added later.

## Gateway findings

Razorpay is the only payment gateway found in the PHP source. HDFC integration was not found. Razorpay has a signature-validation path, but the existing callback/webhook flow needs amount, currency, captured-state, order-ID, atomic-update, and idempotency checks before it is safe to port.

## Phase-0 uncertainties and risks

- Local Prisma introspection found 31 models and no unsupported columns; seven CRM tables from the PHP schema inventory were absent. Verify the intended CRM database before implementation; this local result does not establish production contents.
- Product URLs, the `blog.php` versus `blog/index.php` listing behavior, current `product.php` usage, and the full AJAX action set in CRM need confirmation against live links/browser behavior before implementation.
- Google OAuth callback registration and Razorpay webhook configuration must be reviewed before cutover; do not change provider URLs during Phase 0.
- The target app must not reuse PHP sessions; users may need to sign in again after cutover.
- The checked-in PHP source contains credential-bearing locations. Those values were not copied here; rotate them and configure the new app only through ignored environment files/secret storage.
