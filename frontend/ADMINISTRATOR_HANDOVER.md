# House of Bore administrator handover

This guide describes the admin interface present in the frontend source. Live access, permissions, and persistence depend on a backend that was not included in this workspace. The guide is operational only after the business owner has provisioned an authorized admin account and the production API is verified.

## Sign in and sign out

1. Open the approved store URL and go to `/admin/login` (or use the approved admin link).
2. Sign in with your individually assigned administrator credentials. Do not share accounts or use customer credentials.
3. The server must authorize your role for each section. If you see a session or permission error, stop and contact the system administrator; do not try to bypass route protection.
4. Use the dashboard navigation to open the sections allowed for your role.
5. Use the admin sign-out control when finished, especially on a shared device, and close the browser session.

The `/admin/preview` screen is a read-only development preview and does not represent real business data or production administration.

## Admin sections

The frontend provides sections for overview, products, categories, inventory, orders, payments, deliveries, customers, promotions, reports, settings, notifications, and activity. Which sections and actions are enabled depends on backend-provided permissions and data.

### Products and product images

1. Open **Products** and use the add/create action if your role allows it.
2. Enter approved product details, category, price, status, and variant attributes (such as size and colour) according to the store's product data process.
3. Upload only authorized product images in the formats and size limits accepted by the service. Confirm the image preview and saved product before leaving.
4. Reopen the product on the storefront to verify its public description, image, variants, and price.

The precise fields, upload limits, and image storage provider are defined by the connected backend and are not available in this frontend-only checkout.

### Categories and inventory

- In **Categories**, create or edit approved categories and confirm the storefront navigation reflects the change.
- In **Inventory**, update stock against the correct product variant. Double-check the variant and quantity before saving; inventory must be authoritative on the server.
- Do not use demo products or sample quantities to fulfill real orders.

### Orders, payments, and deliveries

- In **Orders**, search for the order number and review its server-reported status and line items.
- In **Payments**, compare payment status, provider reference, currency, and amount with the provider/backend record. A browser return page is not proof of payment.
- In **Deliveries**, update only statuses your role is authorized to change and only when supported by the fulfillment record. Confirm the saved status in the order and customer tracking view.
- Do not manually mark payments successful or edit order totals to work around a failed/pending integration. Escalate reconciliation to the payments owner.

### Customers, promotions, reports, and activity

- Access customer personal information only when needed for an authorized support task. Never export or share customer data outside approved channels.
- Create promotions only after confirming discount rules, validity dates, eligibility, and budget approval with the business owner.
- Treat reports as server-generated business records and check the date range and currency before sharing.
- Use the activity log for accountability where the backend supplies it. Its existence and retention are not verified in this workspace.

## Safe operating practices

- Make changes in an approved staging environment first when available; use clearly labeled test records and remove them only through the approved process.
- Do not create test orders or payments in production without explicit business authorization and a documented cleanup/reconciliation plan.
- Never paste passwords, provider keys, webhook secrets, or customer data into tickets or chat.
- If a save, upload, or status change is ambiguous, verify the server-side record before repeating the action to avoid duplicates.
- Report unexpected access, payment, inventory, or customer-data behavior to the system owner promptly.

## Administrator operations cadence

- **Each operating day:** review new and pending orders, failed/pending payments, delivery exceptions, low-stock items, and customer support escalations. Verify payment state against server/provider records before acting.
- **Weekly:** reconcile order, payment, inventory, and fulfillment exceptions; review failed administrative actions and activity records if the backend supplies them; escalate stale records to the service owner.
- **Monthly:** confirm your access still matches your job, report unused or unexpected accounts, and review report/export handling and customer-data access. The system owner should review the role matrix and audit-log retention.
- **After an incident or release:** follow the deployment and incident guides; verify the storefront/admin routes and server-backed records before repeating a failed action.

Use the approved operational system for handoffs. Do not store customer exports or credentials in this guide, personal storage, chat, or email.

## Handover gaps

Before staff use this guide against production, the administrator owner must supply the approved store URL, account provisioning and password reset process, role/permission matrix, product image limits, order/payment escalation contacts, delivery status rules, promotion approval rules, and backend audit/retention behavior. These details were not present in the repository and have not been invented here.

For deployment and monitoring see `DEPLOYMENT_RUNBOOK.md` and `OPERATIONS_MONITORING.md`; for security incidents and recovery see `INCIDENT_RESPONSE.md` and `BACKUP_AND_RECOVERY.md`.
