# House of Bore post-launch monitoring and maintenance

**Status:** Operating plan only. No production monitoring, analytics, alert routing, or provider access was configured in this repository.

## Verified architecture and current visibility

- This checkout contains the Vite/React frontend only. It contains no backend source, database configuration, production deployment workflow, hosting account, or database account.
- The frontend calls the API configured through `VITE_API_BASE_URL` (default `/api/v1`) using Axios, credentials, and a 15-second request timeout. `VITE_*` values are public in the built browser bundle.
- The admin dashboard requests aggregate order, revenue, product, and customer data from the API. Payment, order, inventory, and delivery records remain server-owned.
- No Sentry, browser telemetry, uptime check, analytics SDK, or `web-vitals` package/configuration was found. The frontend does not currently send browser errors to an operator.
- `frontend/DEPLOYMENT_AND_RECOVERY.md` and `frontend/ADMINISTRATOR_HANDOVER.md` describe existing deployment and admin boundaries. See also `BACKUP_AND_RECOVERY.md`, `DATABASE_MAINTENANCE.md`, `SECURITY_MAINTENANCE.md`, and `INCIDENT_RESPONSE.md`.

## Monitoring to configure with service owners

Use the monitoring features already supplied by the selected hosting, API, database, and payment providers where available. A vendor and service plan have not been selected here. Route alerts to an owned team mailbox or on-call channel after the owner supplies it; do not send production data to personal accounts.

| Signal | Monitor | Alert/action |
|---|---|---|
| Storefront availability | Public HTTPS homepage and a nested route, from an external probe | Page owner investigates repeated failures; check DNS, TLS, hosting, and SPA fallback. |
| API availability | A backend-owned, read-only health endpoint; do not use a customer or admin endpoint as a synthetic probe | API owner checks service health, deploys, dependencies, and database connectivity. The health endpoint is not present in this frontend repository. |
| Frontend errors | Add an approved browser error reporter only after choosing a provider, privacy settings, source-map access, and redaction policy | Alert on a new widespread error or sustained rise; include release ID and route, exclude credentials, tokens, payment data, and customer fields. |
| API failures and latency | Backend request logs/metrics by route, status, and duration; trace IDs across API and database | Alert on sustained 5xx or latency regressions against an agreed baseline. Do not log request bodies by default. |
| Payments and orders | Server-side provider callbacks, reconciliation queue, order/payment state mismatch, and failed/pending transactions | Page payments/on-call owner for unconfirmed provider callbacks or mismatched settled orders. Never trust browser return URLs as payment evidence. |
| Inventory and delivery | Backend low-stock thresholds, failed inventory reservations, and stale delivery events | Route to operations; reconcile against the authoritative order and inventory records. |
| Backups and database | Backup job result/age, storage capacity, replication/restore status, connection saturation, slow-query summaries | Alert on failed or stale backups, exhausted storage, failed restores, and sustained database degradation. |
| Security | Identity-provider/API failed-login rates, lockouts, privilege changes, audit events, rate-limit blocks, webhook signature failures | Alert on unusual bursts or privileged changes; follow `SECURITY_MAINTENANCE.md` and `INCIDENT_RESPONSE.md`. |

**Initial thresholds are not configured.** Service owners should agree on availability, latency, error-rate, backup-age, and recovery objectives from real baselines and business requirements before enabling paging. Start with warning and critical thresholds, a named owner, and a tested alert delivery path. Avoid paging on isolated transient failures.

## Performance and Core Web Vitals

Collect field data only after privacy review and consent/legal review where required. Review LCP, INP, CLS, page/API latency, image transfer size, and frontend error rate by release and device class. Use a representative, consented field sample plus a repeatable synthetic run. Optimize only when the measurements identify a material regression. This checkout has no field telemetry or measurement results, so no performance finding is claimed.

For image delivery, inspect the actual deployed image URLs, formats, dimensions, cache headers, and CDN behavior. The source currently includes editorial Unsplash URLs; production product-image storage/CDN ownership is not identified.

## Analytics and privacy

No analytics service or tracking configuration is present. Do not add tracking until the business/privacy owner approves the provider, purposes, retention, consent behavior, data residency, and deletion process. If approved, define events for `product_view`, `add_to_cart`, `checkout_started`, `checkout_completed`, and `purchase` with non-identifying product/order metadata only. Keep payment credentials, full addresses, phone, email, authentication tokens, and free-text fields out of analytics. Validate consent withdrawal and deletion paths before release. Revenue and best-seller reporting in the admin UI is API-backed operational reporting, not evidence that web analytics are configured.

## Maintenance schedule

| Cadence | Owner action |
|---|---|
| Daily / each business day | Review availability, API error and latency alerts, failed or pending payments, order/payment mismatches, fulfillment exceptions, low stock, and backup job status. Acknowledge alerts and record owner/action. |
| Weekly | Review error and slow-route trends, failed-login and rate-limit summaries, dependency/advisory notifications, inventory reconciliation exceptions, and alert noise. |
| Monthly | Apply reviewed dependency/security updates in a branch and staging environment; review admin access and inactive accounts; verify backup retention/capacity; review Core Web Vitals and API/database trends; rotate credentials according to provider policy. |
| Quarterly | Perform a documented restore drill in isolation; review incident contacts and access matrix; test alert delivery and rollback; review analytics purpose/consent and retention; check payment webhook verification with provider sandbox fixtures. |
| After each production release | Record commit/artifact and deploy owner; check public routes, assets, API health, login/session, catalogue, checkout readiness, admin access, dashboards, logs, and rollback readiness in a safe environment. |

Record completion, exceptions, and follow-up owner in the team's approved change/operations system. No such system is identified in this repository.
