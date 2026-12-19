# Incident response procedure

Use this procedure for storefront/API outage, suspected compromise, customer-data exposure, payment inconsistency, order/inventory corruption, or backup/restore failure. Production contacts and systems were not supplied; the service owner must fill in the contacts and alert destinations before launch operations rely on this document.

## 1. Triage and assign

1. Record detection time, affected service/routes, first known failure, release/commit, alert/source, and customer/business impact.
2. Assign an incident lead, technical owner, communications owner, and (for security/privacy events) security/privacy lead. Record names and a secure contact channel.
3. Classify impact and urgency using the organization's approved incident policy. If payment integrity, privileged access, or personal data may be affected, escalate immediately to the relevant service owner and privacy/security contact.
4. Do not put credentials, tokens, full payment payloads, or customer records into the incident ticket or chat.

## 2. Contain safely

- Preserve relevant logs, release metadata, request/trace IDs, and provider event IDs with access controls and retention intact.
- Roll back or disable only through the approved deployment/feature controls. Coordinate frontend, API, and database actions; a frontend rollback does not reverse orders or data.
- For suspected credential exposure, revoke/rotate through the secret manager and review access logs. Do not paste the replacement secret into source control or tickets.
- For suspicious administrator access, use backend identity controls to suspend/revoke the account and preserve audit evidence. Do not edit customer or order records as an improvised workaround.
- For payment issues, pause unsafe retries only through approved controls; reconcile provider and server records before changing payment/order state.
- For data exposure, limit access, preserve evidence, and notify the designated privacy/legal owner promptly. They determine notification obligations and deadlines.

## 3. Restore service

1. Identify root cause from hosting, API, database, identity, payment, and deployment telemetry.
2. Choose the smallest approved mitigation. Validate it in staging when time allows; record emergency changes and approver.
3. For database recovery, follow `BACKUP_AND_RECOVERY.md`; restore in isolation, validate, obtain data-owner approval, then cut over.
4. Verify availability, API status/latency, storefront routes/assets, customer/admin session behavior, catalogue, order/payment consistency, and inventory before declaring recovery.
5. Communicate status through the approved customer/support channel without exposing security details or unconfirmed claims.

## 4. Close and learn

Record impact window, affected users/services, timeline, root cause, mitigation, data-loss/recovery window, payment/order reconciliation, notifications, evidence references, and follow-up actions with owners and due dates. Hold a blameless review for significant incidents. Update alerts, runbooks, and restore/security procedures; verify each corrective action.

## Required contacts to fill in

- Hosting/deployment owner and rollback authority.
- API/on-call and database owner.
- Payment operations and provider escalation contacts.
- Security/privacy/legal contact and customer-support lead.
- Approved incident system, alert channel, and customer status channel.
