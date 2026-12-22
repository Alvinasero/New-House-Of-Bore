# HOUSE OF BORE API

Node.js, Express 5, PostgreSQL, and Prisma API for the existing Vite storefront. The API prefix is `/api/v1`.

## Requirements

- Node.js 22.18 or newer (the current workspace has Node 22.19).
- PostgreSQL 14 or newer, reachable using `DATABASE_URL`.
- npm.

## Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set a real local PostgreSQL `DATABASE_URL`, a frontend origin in `FRONTEND_URL`, and a random `SESSION_SECRET` of at least 32 characters in `.env`. `.env` is git-ignored. No credentials belong in source control.

The project pins Prisma ORM 7.10.1 and its PostgreSQL adapter. Prisma 8 is currently a release candidate, and Prisma 6 is out of support, so the CLI is deliberately pinned to the Prisma 7 major line.

Then validate and generate the Prisma client:

```powershell
npm run db:validate
npm run db:generate
```

Validate and generate the reviewed initial migration against a local development database:

```powershell
npm run db:migrate:dev
```

The initial SQL migration is checked in at `prisma/migrations/20261221000100_data_dictionary_initial/`. It has not been applied in this workspace. Do not run development migrations against production. Use `npm run db:migrate:deploy` only in a deployment process with reviewed migrations.

## Run

```powershell
npm run dev
```

`GET http://localhost:3000/api/v1/health` reports API liveness without returning configuration or secrets. `GET /api/v1/ready` checks PostgreSQL and returns 503 while it is unavailable. The server validates required configuration before listening. `npm start` runs without file watching. Business routes require the configured PostgreSQL database and generated Prisma client.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | HTTP listen port, default 3000 |
| `DATABASE_URL` | PostgreSQL URL required by Prisma |
| `FRONTEND_URL` | Comma-separated allowed browser origins; defaults to Vite localhost |
| `SESSION_SECRET` | Secret for customer/admin sessions; minimum 32 characters |
| `DARAJA_ENVIRONMENT` | `sandbox` by default or `production` |
| `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET` | Server-only Safaricom OAuth credentials |
| `DARAJA_SHORTCODE`, `DARAJA_PASSKEY` | Server-only STK Push business credentials |
| `DARAJA_CALLBACK_URL` | Public callback URL; production must use HTTPS |
| `DARAJA_TRANSACTION_TYPE` | STK Push transaction type; defaults to `CustomerPayBillOnline` |
| `DARAJA_ACCOUNT_REFERENCE`, `DARAJA_TRANSACTION_DESCRIPTION` | STK Push reference and description |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` | Optional SMTP delivery for account and order messages |
| `SMS_API_URL`, `SMS_API_TOKEN` | Optional authenticated JSON endpoint for SMS delivery. Endpoint receives `{ to, message }` and should return JSON with an `id` or `messageId` when available. Leave blank for disabled delivery. |
| `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN` | Optional authenticated JSON endpoint for WhatsApp Business delivery using the same request shape. Configure it to use an approved WhatsApp Business sender/templates. Leave blank for disabled delivery. |

## Foundation behavior

- JSON and URL-encoded bodies are limited to 1 MB.
- Helmet security headers and credentialed, allow-listed CORS are enabled.
- A global API rate limit is configured at 120 requests per 15 minutes per client IP. Tune it per route before production.
- Pino HTTP logging does not include request bodies and redacts cookie/authorization headers.
- Errors use `{ success: false, error: { code, message }, requestId }`. Stack traces and unknown internal errors are not sent to clients.
- `/api/v1/health` is liveness; `/api/v1/ready` checks the database.
- Customer/admin authentication uses separate short-lived HttpOnly cookies; see [`AUTHENTICATION.md`](./AUTHENTICATION.md).
- Catalogue and cart endpoints use the existing data dictionary models; see [`CATALOGUE_API.md`](./CATALOGUE_API.md) and [`CART_API.md`](./CART_API.md).
- Checkout requires customer authentication. It calculates price and delivery fees from PostgreSQL, creates order/address/item snapshots and a delivery record, then converts the active cart. M-PESA payment is initiated separately. See [`CHECKOUT_API.md`](./CHECKOUT_API.md).
- Daraja STK Push, callback reconciliation, and customer payment status APIs are implemented. Only verified payment success deducts stock and writes inventory movements. Missing credentials leave M-PESA unavailable.

## Structure

```text
backend/
  prisma/schema.prisma
  src/
    config/       environment and lazy Prisma client
    controllers/  health, catalogue, cart, authentication, checkout handlers
    middleware/   validation, 404, centralized errors
    routes/       API v1 and health routes
    services/     catalogue, cart, image storage, and checkout pricing services
    utils/        shared application error
    validators/   reserved for request schemas
  tests/          built-in Node test runner
  app.js          Express application factory
  server.js       validated process startup and shutdown
```

## API modules planned from the frontend audit

Authentication, customers/addresses, products/categories, cart, checkout, orders, delivery zones, and M-PESA Daraja payment initiation/status are implemented. Delivery tracking updates and admin order fulfilment remain separate work. The frontend contract audit remains in [`FRONTEND_REQUIREMENTS.md`](./FRONTEND_REQUIREMENTS.md).

## Database design

The schema and initial migration implement the 19 core entities plus the two recommended supporting entities in the authoritative `House_Of_Bore_Data_Dictionary_v1.0.docx`. See [`DATABASE_IMPLEMENTATION_CHECKLIST.md`](./DATABASE_IMPLEMENTATION_CHECKLIST.md) for entity and constraint mapping, custom SQL indexes/checks, and the remaining verification status. The design retains KES defaults and decimal currency columns. It prepares payment-time inventory accounting but does not implement payment callbacks or stock deduction services.

## Tests

Run `npm test` after installing backend dependencies. Focused cart and checkout pricing tests can run with `node --test tests/cart-service.test.js tests/checkout-pricing.test.js`. HTTP/database checkout tests require PostgreSQL and generated Prisma client.

## PostgreSQL status in this workspace

At initial setup, no `psql` executable or PostgreSQL Windows service was found. Dependency installation also could not complete because the npm registry was unreachable and Prisma packages were not in the local npm cache. The migration has not been run, and Prisma schema validation/client generation remain unverified. Install/start PostgreSQL, allow npm registry access, create a local database and user, set `DATABASE_URL`, then run the validation, generation, and migration commands above. Never copy production credentials into `.env.example`.

## Daraja configuration and workflow

Copy the placeholders in `.env.example` into the backend `.env`. Use `DARAJA_ENVIRONMENT=sandbox` and valid sandbox credentials; Safaricom must be able to reach `DARAJA_CALLBACK_URL`. Credentials stay server-side. Production requires approved live credentials and an HTTPS callback. No credentials are included here, and live payment readiness is not claimed.

`POST /api/v1/payments/mpesa/stk-push` requires an authenticated customer and accepts only `orderId` and `phoneNumber`. The amount comes from the owned order. OAuth tokens are cached until shortly before expiry. An ambiguous timeout is marked `reconciliation_required`; another prompt is blocked until checked. `POST /api/v1/payments/mpesa/callback` matches stored provider references and queries Daraja's STK status before processing. Sanitized payment events and provider event IDs protect against duplicate callbacks.

Verified success locks inventory rows and atomically deducts stock, creates `stock_sold` ledger records, marks payment and order paid, and confirms a pending order with status history. If stock is insufficient, no partial deduction occurs; the paid attempt enters `reconciliation_required` for support/refund handling. Customer status endpoints are `GET /api/v1/payments/order/:orderId` and `GET /api/v1/payments/:paymentId`. Set frontend `VITE_PAYMENT_API_ENABLED=true` only when the backend is configured. Run mocked client tests with `node --test tests/daraja-client.test.js`; database callback and stock-flow checks require local PostgreSQL and generated Prisma Client.

## Order fulfilment and tracking

Administrator endpoints require the active `hob_admin` session cookie issued by `/admin/auth/login`; customer sessions do not grant access. Admin APIs are `GET /admin/orders` (search, pagination, status/payment/date filters and newest/oldest sort), `GET /admin/orders/statistics`, `GET /admin/orders/:orderId`, `PATCH /admin/orders/:orderId/status`, `GET /admin/orders/:orderId/history`, `GET /admin/deliveries`, `GET /admin/deliveries/:deliveryId`, `PATCH /admin/deliveries/:deliveryId`, `GET /admin/delivery-zones`, `POST /admin/delivery-zones`, and `PATCH /admin/delivery-zones/:zoneId` (all under `/api/v1`). Order transitions are pending→confirmed/cancelled, confirmed→processing/cancelled, processing→shipped/cancelled, shipped→delivered; delivered and cancelled are terminal. Cancellation requires `reason`. Every admin order transition and its history entry commit in one transaction.

Customers use `GET /orders`, `GET /orders/:orderId` (also accepts order number through the existing checkout handler), and `GET /orders/:orderId/tracking`. Results are scoped to the authenticated customer. Delivery transitions are awaiting_dispatch→dispatched/failed, dispatched→delivered/failed, failed→dispatched; delivered is terminal. Dispatch and completion timestamps are recorded on transition. A failed attempt requires a reason. Delivery-zone fee updates affect future checkouts only; order delivery fees remain snapshots. Payment fields are read-only through fulfilment APIs and payment credentials are not returned.

Run verification with `npm run db:validate` and `npm test` from `backend`. Database-backed authorization and transaction tests require a configured PostgreSQL database and generated client.

## Notifications and communication

Apply the checked-in notifications migration with `npm run db:migrate:deploy` (or `npm run db:migrate:dev` locally), then regenerate Prisma with `npm run db:generate`. Notification rows use unique idempotency keys and record pending, sent, and failed status, provider reference, attempts, next retry time, and provider error text. A process-local worker checks due retries every 30 seconds with capped four-attempt exponential backoff; run one API instance or deploy a database-backed worker when scaling horizontally.

Email uses SMTP and Nodemailer. SMS and WhatsApp use optional authenticated JSON provider endpoints; no messages are sent unless endpoints and customer consent are configured. Customers manage channel settings and view their own history at `GET/PATCH /api/v1/customers/me/notification-preferences` and `GET /api/v1/customers/me/notifications`. Phone channels require E.164 numbers and explicit consent. Event hooks cover registration/welcome, verification, password change, order creation, verified M-PESA success, cancellation, processing, dispatch, and delivery. Password reset notifications are pending implementation because no reset workflow exists. `sent` means the provider accepted the request; delivery receipts are not currently processed. Configure endpoint providers for applicable template and opt-out rules.

## Admin analytics

Analytics uses the existing order, payment, order-item, product, inventory, customer, and delivery records. Collected revenue includes only `successful` payments with `paidAt` inside the selected UTC range. Product reports use order item name/price/quantity snapshots and successful orders; inventory is read only. Every endpoint requires an active administrator session.

Endpoints under `/api/v1/admin/analytics`: `overview`, `sales`, `orders`, `products`, `inventory`, `customers`, `deliveries`, and `reports`. Shared query parameters are `range=today|7d|30d|90d|year|custom`; custom requires ISO `from` and `to` dates (inclusive UTC days). List endpoints accept `page` and `limit` (maximum 100); orders also accepts `status`. The dashboard calls the real analytics endpoints and renders verified revenue, order/customer/product counts, trends, recent orders, and stock/delivery alerts. Run `npm test` in backend and `npm run build` in frontend for verification. No analytics database changes or environment variables are required.

## Security controls

Customer and admin sessions are separate HS256 cookies, HttpOnly, SameSite=Lax, and Secure in production. `session_version` is checked on every authenticated request; logout, password change/reset, and email change revoke prior sessions. Apply pending additive migrations, including `20261222000100_session_revocation` and `20261222000200_password_reset_security`, with `npm run db:migrate:deploy`, then run `npm run db:generate`. Password reset tokens are random, stored hashed, expire after 30 minutes, and can be used once. Reset requests return the same accepted response whether the account exists. SMTP must be configured to deliver reset links.

Cookie-authenticated state changes require an allow-listed `Origin`; the M-PESA callback is exempt and independently reconciles against Daraja status. JSON/urlencoded request bodies remain capped at 1 MiB, product image uploads at 5 MiB with format allowlist and signature validation. Image metadata updates cannot replace the stored URL or Cloudinary public ID. Login, registration, payment, and global request limits are configurable through `AUTH_RATE_LIMIT`, `API_RATE_LIMIT`, and `PAYMENT_RATE_LIMIT`. Current rate-limit counters are in process memory; multi-instance deployments need a shared express-rate-limit store for consistent thresholds. Structured logs record auth, admin mutation, rate-limit, and payment anomaly events without credentials or request bodies.

Admin order and delivery mutations require `order_manager` or an administrator role; product management requires the existing `product_manager` or administrator role. Payment callbacks are idempotent by provider/request ID and check provider status, merchant reference, amount, and phone before transactional inventory deduction. Raw payment credentials, PINs, and full callback payloads are not written to application logs. Keep provider secrets in deployment secret storage and use HTTPS in production.
