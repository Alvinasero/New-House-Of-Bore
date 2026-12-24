# Deployment runbook

## Architecture

Deploy the Vite frontend as static files (the included `frontend/vercel.json` configures Vercel builds and SPA routing). Run the Express API as a Node 22.18+ service or container from `backend/`. Use a managed PostgreSQL database with TLS and a persistent object image provider such as Cloudinary. This repository does not configure a hosting account, domain, DNS, or production credentials.

## Environments and secrets

Keep separate development, staging, and production values in each environment's secret manager. Never commit `.env` files. Backend startup validates its environment in `src/config/env.js`. Set `NODE_ENV`, `PORT`, `DATABASE_URL`, `FRONTEND_URL` (comma-separated exact origins), and a unique random `SESSION_SECRET` of at least 32 characters. Optional integration values are listed in `backend/.env.example`. Frontend builds use `VITE_API_BASE_URL` from `frontend/.env.example`; set it to the deployed API's `/api/v1` URL before building. Values prefixed `VITE_` are public, never secrets.

## Build and deploy

1. Provision PostgreSQL, then configure the backend secrets and public API origin.
2. Deploy the backend Dockerfile or run `npm ci`, `npm run db:generate`, and `npm start` in `backend/`. Bind the platform-provided `PORT`.
3. As a release step, run `npm run db:migrate:deploy` from `backend/` against the target database. Back up first and review pending migrations. Do not use `migrate reset` or `db push` in production.
4. Set `VITE_API_BASE_URL` and run `npm ci && npm run build` in `frontend/`; publish `frontend/dist`. Configure the static host to serve `index.html` for client routes (Vercel config is included).
5. Configure exact frontend origins in backend `FRONTEND_URL`, verify HTTPS, then check `GET /api/v1/health` and `GET /api/v1/ready`.

The GitHub Actions workflow at `.github/workflows/ci.yml` runs backend tests, Prisma schema validation, and the frontend production build on pushes and pull requests to `main`. Deployment is intentionally not wired until hosting credentials and target environments are configured. Store any eventual deploy credentials as repository or environment secrets, and deploy only after CI succeeds.

## Database, backups, and rollback

Use a least-privilege application database role, TLS, and the provider's connection pooling guidance. Prisma uses the `DATABASE_URL` supplied at runtime. Schedule encrypted provider backups and point-in-time recovery where available; monitor backup completion and periodically test restore into an isolated database. A manual logical backup can use `pg_dump --format=custom` and restore with `pg_restore` after validating the target. Keep migration history and application releases aligned. Roll back application code to the prior image/build when needed; database migrations must be backward compatible because reverting a deployment does not reverse a migration.

## Payments, notifications, and images

Keep Daraja in sandbox until production credentials and callback URLs have been verified. Set `DARAJA_ENVIRONMENT=production` only after an authorized production cutover; use a publicly reachable HTTPS callback URL and verify callbacks through the existing provider reconciliation. Do not put credentials in frontend variables or logs. Configure SMTP/SMS/WhatsApp only with approved provider accounts and templates. Cloudinary is the persistent image path; configure its credentials server-side. Do not use container-local files as durable upload storage.

## Domain and operations

Choose and register domains before configuring DNS; no domain is assumed here. Point the storefront hostname to the static host and an API subdomain to the backend service. Enable HTTPS at both hosts, redirect HTTP to HTTPS, and add the exact storefront origin to `FRONTEND_URL`. Configure uptime monitoring against `/api/v1/health` and readiness monitoring against `/api/v1/ready`; alert on API errors, database readiness, payment reconciliation failures, notification failures, and backup failures. Logs use Pino and redact authorization and cookies; do not enable request-body logging.

## Verification commands

From `backend/`: `npm test`, `npm run db:validate`, and `npm run db:generate`. From `frontend/`: `npm run build`. For local API startup, provide a dedicated non-production database and valid backend environment, then start with `npm start` and check both health endpoints. The current test suite does not provide a live database integration environment or browser end-to-end coverage. No live deployment is configured by this repository.
