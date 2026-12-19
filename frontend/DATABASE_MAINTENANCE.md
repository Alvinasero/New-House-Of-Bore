# Database maintenance guide

**Current state:** This repository contains no backend or database code, migrations, query logs, database provider settings, or access to production. All checks below require the database/API owner.

## Routine database checks

- Review availability, connection saturation, CPU/memory, storage growth, replication lag, transaction/lock waits, failed connections, and backup age against provider baselines.
- Review slow-query summaries and explain plans using the database provider's approved tooling. Aggregate and redact query parameters so customer data, tokens, and payment details are not copied into dashboards or tickets.
- Check migration status and schema compatibility before releases. Apply migrations through the approved deployment process with a rollback/forward-fix plan; avoid ad hoc production SQL.
- Review index effectiveness, table growth, vacuum/compaction tasks where supported, and connection-pool sizing. Make changes only after a measured issue and staging validation.
- Reconcile orders, order items, payments, inventory reservations/adjustments, and delivery records after incidents or failed jobs. The backend remains authoritative.
- Review database users and service accounts monthly. Use least privilege, separate application and operator identities, rotate credentials through the approved secret manager, and audit privileged actions.
- Confirm backup jobs, retention, encryption, restore access, and restore drills using `BACKUP_AND_RECOVERY.md`.

## Data protection

Do not export production customer data for routine troubleshooting. Use synthetic or minimized data in non-production. Limit logs and support records to necessary identifiers; mask email, phone, address, and payment references. Apply approved retention and deletion rules to database backups, replicas, logs, exports, and analytics. Report suspected unauthorized access or exposure immediately through `INCIDENT_RESPONSE.md`.

## Alert ownership

The database owner must configure alerts for service unavailability, storage pressure, backup failures/staleness, replication lag, connection exhaustion, sustained slow queries, and unusual privileged access. Thresholds and recipients must come from measured production baselines and an approved on-call roster; none are configured or verified here.
