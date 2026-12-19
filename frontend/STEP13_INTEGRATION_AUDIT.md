# Step 13 integration audit

Date: 2026-12-19

## Scope inspected

- The workspace root contains only `frontend/`; there is no backend source, migration/schema file, API route registry, notification worker, or server configuration.
- The supplied ERD is an image, not a database schema artifact. It shows `PRODUCTS`, `PRODUCT_IMAGES`, `PRODUCT_VARIANTS`, `INVENTORIES`, `CATEGORIES`, `CUSTOMERS`, `ORDERS`, `ORDER_ITEMS`, `PAYMENTS`, `DELIVERIES`, `DELIVERY_ZONES`, `ADMINS`, and `STORE_SETTINGS` relationships. It does not show a delivery-event/notification/audit-history table.
- Frontend services, contexts, storefront pages, checkout/payment/order pages, account pages, and the admin dashboard/API boundary were inspected.

## Findings

### Integration blockers

1. There is no configured `.env`; only `.env.example` exists. The example points to `http://localhost:3000/api/v1`, but no backend runs in this workspace. Admin, checkout, payment, customer order, and admin-resource endpoints therefore cannot be exercised or confirmed.
2. Payment, customer order, and admin service paths added in Steps 10–12 are frontend integration contracts, not verified backend routes. Their request/response shapes must be agreed with the backend team before live use.
3. The ERD image does not define delivery event history, notifications, or audit log storage. No database behavior for those areas can be verified here.

### Storefront and data consistency

1. `src/services/productCatalog.js` returns `src/data/products.js` directly. Shop, product details, related products, and search therefore use demonstration catalogue records; there is no live product/category API adapter.
2. Homepage new arrivals and category discovery import local demo data. The home collection/campaign content is static editorial content, not commerce inventory.
3. `src/services/cartService.js` calculates stock from local demo inventory. Cart prices and quantities are persisted in browser localStorage; they cannot be authoritative and must never be accepted as order totals or inventory validation.
4. Product detail copy explicitly labels demonstration prices/stock, but checkout currently permits an order API request containing demo variant IDs if an API URL is configured. This is a production data integrity risk.
5. Checkout does send variant IDs and quantities and server-side validation is described in the UI, but no backend validation is available to inspect. Delivery quote, promotion validation, and order creation responses are also unverified.

### Authentication, API, and operations

1. `src/services/api.js` centralizes Axios base URL, JSON headers, cookies, and timeout. Service layers still repeat error normalization and unwrap logic; there is no common cancellation helper or response/error contract.
2. Customer authentication uses the server session endpoint and does not use browser storage as proof of login. Customer order routes are scoped to `/customers/me/...`; the server must enforce ownership.
3. Admin access is separate and role-aware in the frontend, but all authorization remains a backend responsibility. The admin management interface is schema/permission-driven and has no server to supply those definitions.
4. No notification, realtime update, or client cache infrastructure is present. Do not synthesize payment, delivery, or notification events in the frontend.

## Planned safe integration changes

- Preserve the centralized Axios client and introduce common request helpers for cancellation and normalized errors without changing the cookie-session model.
- Add a live product/category API adapter. Keep local catalogue content explicitly limited to development preview; never silently fall back to demo data after a live API error or in production.
- Block checkout submission when the cart contains demonstration IDs/values; only backend-issued product/variant records can proceed to order creation.
- Keep client cart totals as display estimates and re-fetch/validate the selected variant and price before checkout where a backend endpoint exists.
- Preserve existing routes and avoid database/backend changes because those sources are not in this workspace.

## Not verifiable from this repository

Backend authorization, validation, SQL safety, transactions, webhook idempotency, inventory reservation, order/payment state transitions, foreign keys, upload storage, rate limiting, CSRF cookie policy, notification dispatch, and end-to-end customer/admin journeys require the missing backend and sandbox configuration.

## Changes made after the audit

- Added a live product catalogue adapter and category catalogue adapter on the shared Axios client. Sample products/categories are available only in development with no API URL; production without an API returns no catalogue records. Configured API failures are shown as errors and do not fall back to sample records.
- Shop, product details, homepage arrivals, category discovery, and navigation consume the catalogue adapters. Product requests are abortable and avoid HTTP caching of stock-sensitive catalogue responses; category results use a short 15-second in-memory cache.
- Blocked demonstration product/variant IDs from being submitted to order creation. The backend remains the authority for live prices, discounts, delivery, and stock.
- Cart line quantities now use the last available-quantity value returned with the product for customer-side display, preserve items on refresh, and permit reducing a quantity after stock changes. This is still an estimate; checkout must revalidate it on the server.
- Centralized safe API error-message filtering and 401 session-expiry events in the shared API client while retaining cookie-based session handling.
- No backend route, database schema, provider, or notification changes were possible in this frontend-only workspace.
