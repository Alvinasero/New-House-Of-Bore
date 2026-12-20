# Frontend audit and API requirements

## Existing application

- **Framework:** React 18, React Router 6, Vite 6, JavaScript ES modules. Axios is the HTTP client.
- **Location:** all existing application files remain under `frontend/`; backend is a separate sibling directory.
- **API base:** `VITE_API_BASE_URL`, currently shown as `http://localhost:3000/api/v1` in `frontend/.env.example`. Axios sends cookies with `withCredentials: true`.
- **State:** authentication and admin session are held in React context and restored from backend session routes; cart is in `localStorage`; checkout flow state is in `sessionStorage`; category cache is in memory. Search recents use `sessionStorage`.
- **Demo/static data:** `frontend/src/data/products.js` and `categories.js` are sample catalogue data used only when API configuration is absent in development. Homepage copy and homepage collection presentation are static in `data/homepage.js`; Kenyan counties are a static select list. Product/category API errors do not silently fall back to demo records when an API is configured. Checkout preview payment methods are explicitly labelled as previews.
- **Important boundary:** cart changes are presently local and are not sent to a cart API. Checkout submits an order only through the API contract. No fake payment provider or backend authentication implementation exists.

## Routes and flows

Public storefront routes include `/`, `/shop`, `/search`, `/men`, `/women`, `/shoes`, `/accessories`, `/product/:slug` and `/products/:slug`, `/cart`, plus static information pages. Login/register/password assistance use `/login`, `/register`, and `/forgot-password`. Checkout proceeds through `/checkout/information`, `/checkout/delivery`, `/checkout/payment`, and `/checkout/review`; confirmation/payment return routes are `/order-confirmation/:orderNumber`, `/payment/:orderNumber`, and `/payment/return/:provider`. Customer `/account` pages are protected. `/admin/login` is separate; `/admin/dashboard` and administration modules are protected by frontend guards. Backend authorization must independently enforce the same customer ownership and admin role/permission boundaries.

## API contract inventory

| Feature | Existing frontend request paths | Backend responsibility |
| --- | --- | --- |
| Health | Not yet called by frontend | Liveness and PostgreSQL readiness |
| Customer auth | `GET /auth/session`, `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/password/forgot` | Secure sessions/cookies, password hashing, validation, reset workflow |
| Customer profile | `PATCH /customers/me` | Session-scoped profile update |
| Customer addresses | `GET/POST /customers/me/addresses`, `PUT/DELETE /customers/me/addresses/:addressId` | Ownership checks, default address consistency |
| Catalogue | `GET /products?is_active=true`; slug lookup via `GET /products?slug=…&is_active=true&limit=1`; `GET /categories?is_active=true` | Active/public visibility, variants, inventory, images, filters and pagination |
| Cart | No API calls today; cart is persisted in browser localStorage | Optional guest/customer cart persistence and server-side validation in a later integration step |
| Delivery quote | `POST /delivery/options` with county/town | Active delivery zone and rates |
| Promotion | `POST /promotions/validate` with code/cart data | Validate against server-calculated current prices, dates, and usage limits |
| Checkout/order | `POST /orders`; `GET /orders/:orderNumber/confirmation` | Validate stock/prices, create immutable order/item/address snapshots transactionally, guest or customer order |
| Customer orders | `GET /customers/me/orders`, `GET /customers/me/orders/:orderId`, `GET …/:orderId/tracking`, `POST …/:orderId/cancel` | Customer ownership, paging/filtering, allowed cancellation transitions |
| Payment | `GET /payments/methods`; `GET /orders/:orderNumber/payment`; `POST /orders/:orderNumber/payments`; `POST …/payments/retry`; `GET …/payment-status`; `POST …/payment-return` | Idempotency, provider callbacks, verification, status transitions; no fake provider behavior |
| Admin | `/admin/auth/session`, `/admin/auth/login`, `/admin/auth/logout`, `/admin/dashboard`, `/admin/:resource`, resource detail/create/patch/action, `/admin/:resource/export` | Admin authentication, per-resource permissions, audits, pagination, exports |

The admin resource names in the current service are `products`, `categories`, `inventory`, `orders`, `payments`, `deliveries`, `customers`, `promotions`, `reports`, `notifications`, `activity`, and `settings`.

## Data requirements captured by the Prisma foundation schema

Customers and addresses; separate customer/admin sessions; hierarchical categories; products, product images, variants, and inventory; carts and cart items; orders and immutable order item plus customer/delivery snapshots; payment attempts/idempotency keys; delivery zones/rates/tracking events; promotions/redemptions; admin users and activity audit. KES monetary fields use fixed precision `Decimal(12,2)`, not floating point. Product/category records default inactive so a future admin must explicitly publish real catalogue data. No sample production rows are seeded.

## Current backend boundary

The initial backend deliberately exposes only health/readiness. Authentication, catalogue, checkout, payment, delivery, and admin business APIs remain future implementation work. Existing frontend behavior and demo data have not been replaced.
