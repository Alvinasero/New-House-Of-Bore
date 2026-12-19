# Frontend deployment runbook

This runbook supplements `DEPLOYMENT_AND_RECOVERY.md`. Hosting provider, production domain, deployment pipeline, and live environment are not identified in this checkout. Confirm the production target and authority before deployment.

## Before release

1. Confirm approved commit, change review, target environment, deployment owner, and rollback artifact.
2. In the approved build environment, run `npm ci` and `npm run build` from `frontend/`. Resolve failures. Set the approved public `VITE_API_BASE_URL` and `VITE_SITE_URL`; do not include credentials in `VITE_*` variables.
3. Confirm the API base is the intended HTTPS environment, the API allows the production origin, and no secret is present in the built output.
4. Verify hosting serves static assets, `/robots.txt`, `/sitemap.xml`, and falls back to the SPA entry point for nested routes. Enforce HTTPS and approved redirects at the edge.
5. Check migrations/API compatibility and backup status with their owners. Confirm payment provider mode and webhook configuration with the backend/payment owner.

## Deploy and verify

1. Deploy `frontend/dist/` through the approved provider workflow. Record the deploy ID, commit, artifact, time, and operator.
2. Verify the HTTPS homepage, a shop/category route, product route, cart, login route, nested admin route behavior, CSS/images, and API health using approved test accounts/data.
3. Check browser console and network errors, API status and latency, authentication/session behavior, and admin permissions. Validate checkout readiness without initiating a real payment; use provider sandbox only when authorized.
4. Confirm uptime/error alerts are delivered to their owners and the dashboard shows the release. Monitoring setup is not present in this repository; see `OPERATIONS_MONITORING.md`.

## Rollback

If the release causes material failure, use the hosting provider's approved rollback to the last known-good frontend artifact and verify public routes/API compatibility. Coordinate API or schema rollback separately with backend/database owners. Preserve the failed artifact, logs, and timeline for incident review. Do not use a frontend rollback to alter order/payment/database records.

## Release record

Record commit/artifact and deploy ID; build result; public configuration names (never secret values); checks performed; alerts observed; approver/operator; rollback artifact; and outstanding issues in the team's approved change system.
