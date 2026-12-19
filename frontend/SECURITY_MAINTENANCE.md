# Security maintenance checklist

**Scope and limitation:** Source-level review of the frontend only. This does not verify production TLS, backend authentication/authorization, cookie flags, database security, API rate limits, payment provider configuration, or deployed secrets.

## Verified frontend observations

- Axios uses `withCredentials: true`, a 15-second timeout, and a configurable API base. Production API configuration must use HTTPS. All `VITE_*` values are public build-time values and must contain no secrets.
- Customer and admin session checks and admin route permissions are called through the API. Frontend route guards are convenience controls; the backend must enforce role and object ownership for every request.
- Payment initiation sends an idempotency key. Provider return verification is delegated to the backend; server-side signature verification, replay protection, amount/currency matching, and idempotent state transitions remain unverified.
- The same 401 response interceptor was registered twice in `src/services/api.js`. One duplicate was removed so session-expiry events are dispatched once per rejected response.
- `npm audit --omit=dev` was attempted, but the npm advisory service could not be reached in this environment. Dependency vulnerability status is **unknown**, not clean. Re-run in an approved networked CI environment.
- No production credentials, backend source, or monitoring integration are present in this checkout. No authentication attempts, security events, or production permissions were inspected.

## Monthly security checklist

- [ ] Run `npm audit` for all dependencies and review advisories, reachability, severity, and fixed versions. Update via reviewed lockfile changes and build/functional checks. Do not run blind `npm audit fix` on production branches.
- [ ] Review backend authentication/session controls: HTTPS-only, `Secure`, `HttpOnly`, and appropriate `SameSite` cookies; CSRF defenses for cookie-authenticated writes; expiry, logout invalidation, reset flow, and session rotation.
- [ ] Verify server-side RBAC for every admin endpoint, least privilege, customer ownership isolation, account status, and audit trail. Review admin accounts and revoke access promptly when roles change.
- [ ] Review failed-login, lockout, MFA (if supported), password reset, rate-limit, and suspicious-IP signals. Apply rate limits server-side to login/reset, checkout/payment, search, and sensitive admin operations; do not rely on the browser.
- [ ] Verify API CORS allowlists, security headers, request/body limits, validation, upload scanning/type/size restrictions, and safe error responses.
- [ ] Verify webhook signatures against the raw provider request body, timestamp/replay limits, event idempotency, order/amount/currency matching, and secret rotation. Confirm callbacks cannot mark an order paid from a browser return alone.
- [ ] Inspect secret-manager access and logs. Confirm provider keys, DB credentials, signing keys, and webhook secrets are absent from Git, CI output, browser assets/source maps, and public issue reports. Rotate on exposure.
- [ ] Review logs and analytics for data minimization, redaction, access controls, retention, and deletion. Do not log passwords, session tokens, full payment payloads, or unnecessary customer PII.

## Release security checks

- [ ] Build from a reviewed commit with a locked dependency install (`npm ci`) in authorized CI.
- [ ] Confirm production variables contain only public frontend values and point to approved HTTPS origins.
- [ ] Review deployed source-map access, SPA fallback, TLS certificate, redirects, and production security headers with the hosting owner.
- [ ] Exercise login/session expiry, authorization-denied paths, rate-limit responses, and payment webhook fixtures in staging using synthetic accounts and provider sandbox only.
- [ ] Record reviewer, release, evidence location, exceptions, and remediation owner. Do not probe production accounts or payments without authorization.
