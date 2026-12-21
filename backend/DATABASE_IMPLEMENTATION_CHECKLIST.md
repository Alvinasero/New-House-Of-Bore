# Database implementation checklist

Baseline: [`docs/House_Of_Bore_Data_Dictionary_v1.0.docx`](./docs/House_Of_Bore_Data_Dictionary_v1.0.docx). Prisma fields map to the dictionary's snake_case table and column names. The migration is hand-authored from that baseline because Prisma and PostgreSQL were not available to generate or apply it in this environment.

## Entity coverage

| Data dictionary entity | Prisma model | Migration table | Review |
| --- | --- | --- | --- |
| customers | `Customer` | `customers` | Implemented. Email case-insensitive uniqueness is custom SQL. |
| customer_authentication | `CustomerAuthentication` | `customer_authentication` | Implemented. Provider identity and per-customer provider uniqueness. |
| customer_addresses | `CustomerAddress` | `customer_addresses` | Implemented. One default address per customer uses a partial index. |
| categories | `Category` | `categories` | Implemented. Parent self-reference check is custom SQL; cycle prevention remains application logic. |
| products | `Product` | `products` | Implemented. Non-negative base price and admin creator FK. |
| product_variants | `ProductVariant` | `product_variants` | Implemented. Flexible JSONB attributes and non-negative optional override price. |
| product_images | `ProductImage` | `product_images` | Implemented. At most one primary image per product uses a partial index. |
| inventories | `Inventory` | `inventories` | Implemented. One row per variant and non-negative stock checks. |
| inventory_movements | `InventoryMovement` | `inventory_movements` | Implemented. Positive movement magnitude and non-negative before/after balances. |
| carts | `Cart` | `carts` | Implemented. Exactly one customer or guest token; one active customer cart uses a partial index. |
| cart_items | `CartItem` | `cart_items` | Implemented. Positive quantity and unique cart/variant pair. |
| orders | `Order` | `orders` | Implemented. Authenticated customer FK, snapshots, totals and statuses constrained. |
| order_items | `OrderItem` | `order_items` | Implemented. Historical snapshots, positive quantity and line total check. |
| payments | `Payment` | `payments` | Implemented. Attempts remain separate; non-null transaction codes are unique. |
| delivery_zones | `DeliveryZone` | `delivery_zones` | Implemented. Non-negative current fee. |
| deliveries | `Delivery` | `deliveries` | Implemented. One delivery per order, snapshot and status fields. |
| admins | `Admin` | `admins` | Implemented as a separate identity table. |
| store_settings | `StoreSetting` | `store_settings` | Implemented. Constant-expression unique index enforces one row without adding a dictionary column. |
| order_status_history | `OrderStatusHistory` | `order_status_history` | Implemented. Indexed audit history and optional admin actor. |
| email_verification_tokens (recommended) | `EmailVerificationToken` | `email_verification_tokens` | Implemented with hashed-token storage and expiry/use timestamps. |
| payment_events (recommended) | `PaymentEvent` | `payment_events` | Implemented with sanitized JSONB payload, dedupe key and processing state. |

## Important integrity mapping

- UUID IDs use Prisma `String @db.Uuid` with `@default(uuid())`; monetary columns use `Decimal @db.Decimal(12, 2)`; JSONB uses `Json @db.JsonB`; timestamps use `DateTime @db.Timestamptz(6)`.
- `customers_email_lower_uq` enforces case-insensitive email uniqueness. A partial unique phone index permits multiple absent phones.
- Authentication identities have unique `(provider, provider_user_id)` and `(customer_id, provider)` pairs.
- Partial indexes enforce one default address, one primary product image, and one active customer-owned cart. Guest cart tokens are unique. A cart CHECK requires exactly one of customer or guest token.
- Price, amount, inventory, movement and item quantity CHECK constraints prevent negative values and invalid line totals. A cart item quantity must be greater than zero.
- All historical commerce FKs use `ON DELETE RESTRICT`. Referenced catalogue/accounts should be deactivated, not deleted.
- Partial unique indexes enforce non-null payment transaction code and provider event identifier uniqueness. Delivery order is unique.
- Store settings uses a unique index on constant `true` to enforce a singleton without adding a column absent from the dictionary.
- JSONB object checks guard variant attributes and address/payload snapshots. Variant option keys, category cycles, workflow transitions, and payment callback authenticity remain application/service responsibilities.
- The schema uses constrained `String` fields rather than native Prisma enums for dictionary `VARCHAR` status/provider columns; SQL CHECK constraints preserve the specified PostgreSQL types. Provider itself stays open to future providers.
- No seed data is included: store contact data, real catalogue, delivery pricing and administrator identity must be supplied by the owner. No fake customer, order or payment records are created.

## Verification and remaining review

- [x] Data dictionary located and read.
- [x] Prisma models cover 19 core entities and 2 recommended supporting entities.
- [x] Initial PostgreSQL migration and `migration_lock.toml` created.
- [x] Custom SQL checks and partial/expression indexes included.
- [ ] Prisma schema validation and client generation: blocked because npm dependencies could not be installed in this environment.
- [ ] Database connection and migration execution: blocked because PostgreSQL/`psql` is not installed or configured here.
- [ ] Live FK/index checks: require a configured local PostgreSQL database and successful migration.
- [ ] Manual comparison and approval of the generated schema/migration against the DOCX baseline remains required after Prisma validation is available.

## Deviations from the dictionary

No entity or dictionary column was intentionally omitted or renamed. `updated_at` columns keep the database `DEFAULT now()` and Prisma `@updatedAt`; application updates are expected to maintain the timestamp. Additive checks constrain known account, provider, order, payment, cart, movement, delivery and callback statuses. The dictionary allows constrained VARCHAR for these values. Checkout/auth services and stock deduction were explicitly not implemented here.
