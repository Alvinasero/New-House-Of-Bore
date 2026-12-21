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

## Foundation behavior

- JSON and URL-encoded bodies are limited to 1 MB.
- Helmet security headers and credentialed, allow-listed CORS are enabled.
- A global API rate limit is configured at 120 requests per 15 minutes per client IP. Tune it per route before production.
- Pino HTTP logging does not include request bodies and redacts cookie/authorization headers.
- Errors use `{ success: false, error: { code, message }, requestId }`. Stack traces and unknown internal errors are not sent to clients.
- `/api/v1/health` is liveness; `/api/v1/ready` checks the database.
- Customer/admin authentication uses separate short-lived HttpOnly cookies; see [`AUTHENTICATION.md`](./AUTHENTICATION.md).
- Catalogue and cart endpoints use the existing data dictionary models; see [`CATALOGUE_API.md`](./CATALOGUE_API.md) and [`CART_API.md`](./CART_API.md).
- Checkout requires customer authentication. It calculates price and delivery fees from PostgreSQL, creates an unpaid order with address/item snapshots, a delivery record, and a pending payment intent, then converts the active cart. Checkout does not call a payment provider or deduct stock. See [`CHECKOUT_API.md`](./CHECKOUT_API.md).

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

Authentication, customers/addresses, products/categories, cart, checkout, orders, and delivery-zone reads are implemented. Payment initiation/verification, inventory deduction, delivery tracking updates, and admin order fulfilment remain separate work. The frontend contract audit remains in [`FRONTEND_REQUIREMENTS.md`](./FRONTEND_REQUIREMENTS.md).

## Database design

The schema and initial migration implement the 19 core entities plus the two recommended supporting entities in the authoritative `House_Of_Bore_Data_Dictionary_v1.0.docx`. See [`DATABASE_IMPLEMENTATION_CHECKLIST.md`](./DATABASE_IMPLEMENTATION_CHECKLIST.md) for entity and constraint mapping, custom SQL indexes/checks, and the remaining verification status. The design retains KES defaults and decimal currency columns. It prepares payment-time inventory accounting but does not implement payment callbacks or stock deduction services.

## Tests

Run `npm test` after installing backend dependencies. Focused cart and checkout pricing tests can run with `node --test tests/cart-service.test.js tests/checkout-pricing.test.js`. HTTP/database checkout tests require PostgreSQL and generated Prisma client.

## PostgreSQL status in this workspace

At initial setup, no `psql` executable or PostgreSQL Windows service was found. Dependency installation also could not complete because the npm registry was unreachable and Prisma packages were not in the local npm cache. The migration has not been run, and Prisma schema validation/client generation remain unverified. Install/start PostgreSQL, allow npm registry access, create a local database and user, set `DATABASE_URL`, then run the validation, generation, and migration commands above. Never copy production credentials into `.env.example`.
