# Deployment and recovery notes

This document records what can be established from the checked-out frontend. Confirm unknown provider-specific settings with the person who owns the production hosting before deploying.

## Current deployment facts

- Frontend source directory: `frontend/`.
- Git production candidate branch in this checkout: `main` at `bbd44b4`. This does not prove which branch, if any, is deployed.
- Frontend hosting provider, backend hosting provider, database host, domain registrar/DNS, and CI/CD workflow: **not identified in this repository**.
- This workspace contains no backend source or production `.env` file. The only example setting is `VITE_API_BASE_URL=http://localhost:3000/api/v1`.
- Do not use the example localhost API value in a public deployment.

## Build and deploy

From `frontend/`:

```sh
npm ci
npm run build
```

The build output is `frontend/dist/`. Set the following public build variables in the hosting environment before building:

| Variable | Required use | Secret? |
|---|---|---|
| `VITE_API_BASE_URL` | HTTPS base URL of the approved API, including the API prefix used by the backend (for example `/api/v1`) | No; anything prefixed `VITE_` is included in browser code. Never put credentials here. |
| `VITE_SITE_URL` | Approved canonical public origin, e.g. `https://shop.example` (replace with the actual authorized domain) | No |

The build script generates `sitemap.xml` and `robots.txt` when `VITE_SITE_URL` is a valid public HTTPS origin. If it is missing, sitemap generation is skipped with a warning. Deploy the contents of `dist/` and configure the host to serve the SPA entry point for client-side routes while serving static assets and `/robots.txt` and `/sitemap.xml` normally. Enforce HTTPS at the hosting/edge layer.

The repository does not reveal a hosting provider's deployment command, production environment name, or automated deploy trigger; do not infer one. Use the provider's approved deployment process after confirming its project and target environment.

## Integrations and configuration

- API service: `VITE_API_BASE_URL` must point to the production or staging API matching the target environment.
- Payments: provider credentials belong only in the backend's secret manager. Configure M-Pesa, Flutterwave, and PayPal credentials, modes, callback/return URLs, webhook secrets, and allowed currencies at the provider and backend. No frontend environment variable should contain a provider secret.
- Product image storage: current sample/editorial images reference Unsplash. A production upload/storage provider is not identified; confirm backend upload validation, storage permissions, and CDN URLs with the backend owner.
- Email: no provider or email environment variable is identified in this frontend. Confirm sender/domain verification and credentials with the backend/operations owner.
- Domain/DNS: the approved hostname and DNS records are not present. Confirm ownership, DNS target, certificate provisioning, redirects, and renewal monitoring with the domain owner.

## Recovery

### Database backup and restore

There is no database host or backup interface in this project, so these are owner-run operational steps, not executable commands:

1. Identify the production database and its approved backup mechanism with the database owner.
2. Confirm automated schedule, retention duration, encryption, access control, and alerting; record them in the operations runbook.
3. For recovery, select a known-good backup, restore it to an isolated recovery environment first, validate schema and representative records, and obtain the data owner/operator approval before production cutover.
4. Record the restore date, backup identifier, validation, duration, and any data-loss window. Schedule and record a restoration drill; none is evidenced in this repository.
5. Never test restore procedures by overwriting the production database.

### Frontend redeployment

1. Confirm the approved commit and hosting target with the deployment owner.
2. Restore the public build variables in the host's environment configuration (`VITE_API_BASE_URL`, `VITE_SITE_URL`); recover backend-only secrets through its secret manager, never from Git or the frontend bundle.
3. Run `npm ci` and `npm run build` from `frontend/`; resolve build errors and the sitemap warning before a public SEO deployment.
4. Deploy `frontend/dist/` through the identified hosting provider. Verify the homepage, a nested client-side route, static assets, API connectivity, HTTPS, and rollback procedure.
5. If verification fails, redeploy the previously approved frontend artifact/commit using the host's documented rollback. Coordinate API/database rollback with their owners; frontend rollback does not restore backend data.

## Troubleshooting checklist

- Blank page or missing nested routes: inspect hosting SPA fallback, browser console, and asset paths.
- Empty catalogue or setup notice: confirm the deployed `VITE_API_BASE_URL`, API availability, CORS policy, and catalogue endpoint response.
- Sitemap absent: confirm `VITE_SITE_URL` was present at build time and verify the deployed `/sitemap.xml` and `/robots.txt`.
- Login/session failures: inspect API health, HTTPS cookie attributes, allowed origins, and backend session logs; do not weaken cookie or CORS settings as a quick fix.
- Payment pending/failure: use provider/backend transaction logs and verified callbacks; never mark an order paid from a browser return URL alone.
- Product image upload failure: inspect backend validation and storage/CDN permissions. Do not make a storage bucket public to bypass authorization.

## Post-launch operating guides

- `DEPLOYMENT_RUNBOOK.md` covers release checks, deployment verification, and frontend rollback.
- `OPERATIONS_MONITORING.md` records the monitoring plan, current observability gaps, analytics/privacy requirements, and maintenance cadence.
- `BACKUP_AND_RECOVERY.md` and `DATABASE_MAINTENANCE.md` cover owner-configured backup policy, isolated restore drills, and database checks.
- `SECURITY_MAINTENANCE.md` and `INCIDENT_RESPONSE.md` cover recurring security reviews and incident handling.
- `ADMINISTRATOR_HANDOVER.md` includes daily, weekly, and monthly store operations.
