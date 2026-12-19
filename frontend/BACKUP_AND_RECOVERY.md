# Backup and recovery guide

**Current state:** No database provider, backup job, retention policy, backup evidence, or restore test is available in this frontend checkout. Do not treat this guide as proof that backups are running.

## Establish backup policy

The database owner must identify the production database, backup mechanism, encryption and key owner, isolated storage account, access controls, monitoring, and recovery contacts. The business and data owners must approve recovery point objective (maximum acceptable data loss) and recovery time objective before a retention schedule is committed.

Proposed policy for owner approval: encrypted automated daily backups, point-in-time recovery where supported, daily restore points for 35 days, monthly recovery points for 12 months, and a quarterly isolated restore drill. Adjust this proposal for legal retention, order volume, provider capability, and cost. Keep backup access separate from production write access and enable alerts for failed or stale jobs. Do not create a paid storage/service plan without authorization.

## Restore procedure

1. Declare an incident using `INCIDENT_RESPONSE.md`; name the incident lead and database operator. Record the required recovery point and service impact.
2. Freeze or pause writes only through the approved incident/change process. Preserve provider logs and current database state where safe.
3. Select a known-good backup and verify its identifier, timestamp, encryption/key availability, and integrity metadata. Do not send backup files to chat or personal storage.
4. Restore into a restricted, isolated recovery environment. Never test by overwriting production.
5. Validate schema/migrations and record counts or checksums for agreed critical entities: customers, orders, order items, payments, inventory, and delivery records. Check referential integrity and consistency between order/payment/inventory state.
6. Have the data owner approve the validation and the proposed cutover. Confirm application compatibility, credentials, network controls, and backup coverage before routing traffic.
7. Cut over using the database/provider's approved procedure. Monitor API errors, database health, order/payment reconciliation, and customer support reports.
8. Record backup ID, recovery point, RPO achieved, duration, validation evidence, approvers, data-loss window, and follow-up actions in the incident record.

## Recovery drill

At least quarterly, restore a recent encrypted backup to an isolated environment. Measure actual recovery time and data-loss window against owner-approved objectives; verify decryption, access controls, application schema compatibility, and cleanup. Retain drill results and correct failures before relying on the backup for production recovery.

## Frontend artifact recovery

Frontend rollback is separate from database recovery. Retain each approved `frontend/dist/` artifact and commit identifier in the authorized deployment system. Redeploy the last known-good artifact using `DEPLOYMENT_AND_RECOVERY.md`; do not roll back database state to fix a frontend-only defect.
