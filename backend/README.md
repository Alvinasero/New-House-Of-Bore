# HOUSE OF BORE API

Node.js, Express 5, PostgreSQL, and Prisma foundation for the existing Vite storefront. The API prefix is `/api/v1`. Only liveness and readiness are operational in this foundation; business routes are intentionally not advertised as working.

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

Create a development migration only after a local database is available and its target has been confirmed:

```powershell
npm run db:migrate:dev -- --name foundation
```

No migration was created or applied as part of foundation setup. Do not run development migrations against a production database. Use `npm run db:migrate:deploy` only in a deployment process with a reviewed migration.

## Run

```powershell
npm run dev
```

`GET http://localhost:3000/api/v1/health` reports API liveness without returning configuration or secrets. `GET /api/v1/ready` checks PostgreSQL and returns 503 while it is unavailable. The server validates required configuration before listening. `npm start` runs without file watching.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | HTTP listen port, default 3000 |
| `DATABASE_URL` | PostgreSQL URL required by Prisma |
| `FRONTEND_URL` | Comma-separated allowed browser origins; defaults to Vite localhost |
| `SESSION_SECRET` | Reserved secret for the secure session implementation; minimum 32 characters |

## Foundation behavior

- JSON and URL-encoded bodies are limited to 1 MB.
- Helmet security headers and credentialed, allow-listed CORS are enabled.
- A global API rate limit is configured at 120 requests per 15 minutes per client IP. Tune it per route before production.
- Pino HTTP logging does not include request bodies and redacts cookie/authorization headers.
- Errors use `{ success: false, error: { code, message }, requestId }`. Stack traces and unknown internal errors are not sent to clients.
- `/api/v1/health` is liveness; `/api/v1/ready` checks the database. No customer/admin auth or commerce endpoint is implemented yet.

## Structure

```text
backend/
  prisma/schema.prisma
  src/
    config/       environment and lazy Prisma client
    controllers/  liveness/readiness handlers
    middleware/   validation, 404, centralized errors
    routes/       API v1 and health routes
    services/     reserved for business services
    utils/        shared application error
    validators/   reserved for request schemas
  tests/          built-in Node test runner
  app.js          Express application factory
  server.js       validated process startup and shutdown
```

## API modules planned from the frontend audit

`auth`, `customers`, `products`, `categories`, `cart`, `checkout`, `orders`, `payments`, `deliveries`, and `admin` are future modules. Their current frontend contracts and static fallbacks are recorded in [`FRONTEND_REQUIREMENTS.md`](./FRONTEND_REQUIREMENTS.md). No placeholder business route returns fake data.

## Tests

Run `npm test` for environment validation, health/readiness, CORS, and error response tests. Tests do not require PostgreSQL except the readiness success case uses an injected database stub; actual database connectivity must be checked against a configured PostgreSQL server.

## PostgreSQL status in this workspace

At initial setup, no `psql` executable or PostgreSQL Windows service was found. Database connectivity and migration readiness therefore remain unverified. Install/start PostgreSQL, create a local database and user, set `DATABASE_URL`, then run the validation and generation commands above. Never copy production credentials into `.env.example`.
