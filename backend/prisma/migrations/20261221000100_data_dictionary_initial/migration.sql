-- Initial schema generated from House_Of_Bore_Data_Dictionary_v1.0.
-- UUID values are supplied by Prisma's @default(uuid()) unless an application inserts them directly.

CREATE TABLE "customers" (
  "customer_id" UUID NOT NULL,
  "first_name" VARCHAR(100) NOT NULL,
  "last_name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "phone" VARCHAR(30),
  "email_verified" BOOLEAN NOT NULL DEFAULT false,
  "account_status" VARCHAR(20) NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customers_pkey" PRIMARY KEY ("customer_id"),
  CONSTRAINT "customers_account_status_check" CHECK ("account_status" IN ('active', 'suspended', 'disabled'))
);

CREATE TABLE "admins" (
  "admin_id" UUID NOT NULL,
  "full_name" VARCHAR(150) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" VARCHAR(30) NOT NULL DEFAULT 'admin',
  "account_status" VARCHAR(20) NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admins_pkey" PRIMARY KEY ("admin_id"),
  CONSTRAINT "admins_account_status_check" CHECK ("account_status" IN ('active', 'suspended', 'disabled'))
);

CREATE TABLE "customer_authentication" (
  "auth_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "provider" VARCHAR(20) NOT NULL,
  "provider_user_id" VARCHAR(255) NOT NULL,
  "password_hash" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_authentication_pkey" PRIMARY KEY ("auth_id"),
  CONSTRAINT "customer_authentication_provider_check" CHECK ("provider" IN ('email', 'google')),
  CONSTRAINT "customer_authentication_password_check" CHECK (("provider" = 'email' AND "password_hash" IS NOT NULL) OR ("provider" = 'google' AND "password_hash" IS NULL)),
  CONSTRAINT "customer_authentication_customer_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "customer_addresses" (
  "address_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "recipient_name" VARCHAR(150) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "county" VARCHAR(100) NOT NULL,
  "town" VARCHAR(100) NOT NULL,
  "area" VARCHAR(150),
  "address_details" TEXT NOT NULL,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("address_id"),
  CONSTRAINT "customer_addresses_customer_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "categories" (
  "category_id" UUID NOT NULL,
  "parent_category_id" UUID,
  "name" VARCHAR(120) NOT NULL,
  "slug" VARCHAR(150) NOT NULL,
  "description" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("category_id"),
  CONSTRAINT "categories_parent_not_self_check" CHECK ("parent_category_id" IS NULL OR "parent_category_id" <> "category_id"),
  CONSTRAINT "categories_parent_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "categories"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "products" (
  "product_id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "name" VARCHAR(180) NOT NULL,
  "slug" VARCHAR(200) NOT NULL,
  "description" TEXT,
  "base_price" DECIMAL(12,2) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "products_pkey" PRIMARY KEY ("product_id"),
  CONSTRAINT "products_base_price_check" CHECK ("base_price" >= 0),
  CONSTRAINT "products_category_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "admins"("admin_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "product_variants" (
  "variant_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "sku" VARCHAR(80) NOT NULL,
  "attributes" JSONB NOT NULL DEFAULT '{}',
  "price" DECIMAL(12,2),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_variants_pkey" PRIMARY KEY ("variant_id"),
  CONSTRAINT "product_variants_price_check" CHECK ("price" IS NULL OR "price" >= 0),
  CONSTRAINT "product_variants_attributes_object_check" CHECK (jsonb_typeof("attributes") = 'object'),
  CONSTRAINT "product_variants_product_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "product_images" (
  "image_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "image_url" TEXT NOT NULL,
  "cloudinary_public_id" VARCHAR(255),
  "alt_text" VARCHAR(255),
  "display_order" INTEGER NOT NULL DEFAULT 0,
  "is_primary" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_images_pkey" PRIMARY KEY ("image_id"),
  CONSTRAINT "product_images_product_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "inventories" (
  "inventory_id" UUID NOT NULL,
  "variant_id" UUID NOT NULL,
  "quantity_available" INTEGER NOT NULL DEFAULT 0,
  "quantity_reserved" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventories_pkey" PRIMARY KEY ("inventory_id"),
  CONSTRAINT "inventories_nonnegative_stock_check" CHECK ("quantity_available" >= 0 AND "quantity_reserved" >= 0),
  CONSTRAINT "inventories_variant_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "inventory_movements" (
  "movement_id" UUID NOT NULL,
  "variant_id" UUID NOT NULL,
  "movement_type" VARCHAR(30) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "previous_quantity" INTEGER NOT NULL,
  "new_quantity" INTEGER NOT NULL,
  "reason" TEXT,
  "reference_type" VARCHAR(40),
  "reference_id" UUID,
  "admin_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("movement_id"),
  CONSTRAINT "inventory_movements_type_check" CHECK ("movement_type" IN ('stock_received', 'stock_adjustment', 'stock_sold', 'stock_returned')),
  CONSTRAINT "inventory_movements_quantities_check" CHECK ("quantity" > 0 AND "previous_quantity" >= 0 AND "new_quantity" >= 0),
  CONSTRAINT "inventory_movements_variant_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "inventory_movements_admin_fkey" FOREIGN KEY ("admin_id") REFERENCES "admins"("admin_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "carts" (
  "cart_id" UUID NOT NULL,
  "customer_id" UUID,
  "guest_token" VARCHAR(255),
  "status" VARCHAR(20) NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6),
  CONSTRAINT "carts_pkey" PRIMARY KEY ("cart_id"),
  CONSTRAINT "carts_owner_check" CHECK (("customer_id" IS NOT NULL) <> ("guest_token" IS NOT NULL)),
  CONSTRAINT "carts_status_check" CHECK ("status" IN ('active', 'converted', 'expired')),
  CONSTRAINT "carts_customer_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "cart_items" (
  "cart_item_id" UUID NOT NULL,
  "cart_id" UUID NOT NULL,
  "variant_id" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cart_items_pkey" PRIMARY KEY ("cart_item_id"),
  CONSTRAINT "cart_items_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "cart_items_cart_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("cart_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "cart_items_variant_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "orders" (
  "order_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "order_number" VARCHAR(40) NOT NULL,
  "subtotal" DECIMAL(12,2) NOT NULL,
  "delivery_fee" DECIMAL(12,2) NOT NULL,
  "total_amount" DECIMAL(12,2) NOT NULL,
  "order_status" VARCHAR(25) NOT NULL DEFAULT 'pending',
  "payment_status" VARCHAR(30) NOT NULL DEFAULT 'unpaid',
  "delivery_address" JSONB NOT NULL,
  "cancellation_reason" TEXT,
  "cancelled_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "orders_pkey" PRIMARY KEY ("order_id"),
  CONSTRAINT "orders_amounts_check" CHECK ("subtotal" >= 0 AND "delivery_fee" >= 0 AND "total_amount" >= 0 AND "total_amount" = "subtotal" + "delivery_fee"),
  CONSTRAINT "orders_status_check" CHECK ("order_status" IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  CONSTRAINT "orders_payment_status_check" CHECK ("payment_status" IN ('unpaid', 'pending', 'successful', 'failed', 'cancelled', 'expired', 'reconciliation_required')),
  CONSTRAINT "orders_delivery_address_object_check" CHECK (jsonb_typeof("delivery_address") = 'object'),
  CONSTRAINT "orders_customer_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "orders_cancelled_by_fkey" FOREIGN KEY ("cancelled_by") REFERENCES "admins"("admin_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "order_items" (
  "order_item_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "variant_id" UUID,
  "product_name" VARCHAR(180) NOT NULL,
  "sku" VARCHAR(80) NOT NULL,
  "size" VARCHAR(80),
  "colour" VARCHAR(80),
  "unit_price" DECIMAL(12,2) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "line_total" DECIMAL(12,2) NOT NULL,
  CONSTRAINT "order_items_pkey" PRIMARY KEY ("order_item_id"),
  CONSTRAINT "order_items_amount_check" CHECK ("unit_price" >= 0 AND "quantity" > 0 AND "line_total" >= 0 AND "line_total" = "unit_price" * "quantity"),
  CONSTRAINT "order_items_order_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "order_items_variant_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "payments" (
  "payment_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "payment_method" VARCHAR(30) NOT NULL,
  "provider" VARCHAR(40) NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "payment_status" VARCHAR(30) NOT NULL DEFAULT 'pending',
  "merchant_request_id" VARCHAR(100),
  "checkout_request_id" VARCHAR(100),
  "transaction_code" VARCHAR(100),
  "phone_number" VARCHAR(30),
  "failure_reason" TEXT,
  "paid_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("payment_id"),
  CONSTRAINT "payments_amount_check" CHECK ("amount" > 0),
  CONSTRAINT "payments_status_check" CHECK ("payment_status" IN ('pending', 'successful', 'failed', 'cancelled', 'expired', 'reconciliation_required')),
  CONSTRAINT "payments_order_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "delivery_zones" (
  "delivery_zone_id" UUID NOT NULL,
  "zone_name" VARCHAR(120) NOT NULL,
  "county" VARCHAR(100) NOT NULL,
  "town" VARCHAR(100),
  "delivery_fee" DECIMAL(12,2) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "delivery_zones_pkey" PRIMARY KEY ("delivery_zone_id"),
  CONSTRAINT "delivery_zones_fee_check" CHECK ("delivery_fee" >= 0)
);

CREATE TABLE "deliveries" (
  "delivery_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "delivery_zone_id" UUID NOT NULL,
  "recipient_name" VARCHAR(150) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "delivery_address" JSONB NOT NULL,
  "delivery_status" VARCHAR(30) NOT NULL DEFAULT 'awaiting_dispatch',
  "tracking_number" VARCHAR(100),
  "dispatched_at" TIMESTAMPTZ(6),
  "delivered_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "deliveries_pkey" PRIMARY KEY ("delivery_id"),
  CONSTRAINT "deliveries_status_check" CHECK ("delivery_status" IN ('awaiting_dispatch', 'dispatched', 'delivered', 'failed')),
  CONSTRAINT "deliveries_address_object_check" CHECK (jsonb_typeof("delivery_address") = 'object'),
  CONSTRAINT "deliveries_order_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "deliveries_zone_fkey" FOREIGN KEY ("delivery_zone_id") REFERENCES "delivery_zones"("delivery_zone_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "store_settings" (
  "setting_id" UUID NOT NULL,
  "store_name" VARCHAR(150) NOT NULL,
  "store_email" VARCHAR(255),
  "store_phone" VARCHAR(30),
  "whatsapp_number" VARCHAR(30),
  "store_address" TEXT,
  "currency" CHAR(3) NOT NULL DEFAULT 'KES',
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "store_settings_pkey" PRIMARY KEY ("setting_id")
);

CREATE TABLE "order_status_history" (
  "history_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "previous_status" VARCHAR(25),
  "new_status" VARCHAR(25) NOT NULL,
  "changed_by" UUID,
  "change_reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("history_id"),
  CONSTRAINT "order_status_history_order_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "order_status_history_admin_fkey" FOREIGN KEY ("changed_by") REFERENCES "admins"("admin_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "email_verification_tokens" (
  "token_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "token_hash" VARCHAR(255) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("token_id"),
  CONSTRAINT "email_verification_tokens_customer_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "payment_events" (
  "payment_event_id" UUID NOT NULL,
  "payment_id" UUID,
  "provider" VARCHAR(40) NOT NULL,
  "provider_event_id" VARCHAR(150),
  "checkout_request_id" VARCHAR(100),
  "payload" JSONB NOT NULL,
  "processing_status" VARCHAR(25) NOT NULL DEFAULT 'received',
  "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processed_at" TIMESTAMPTZ(6),
  CONSTRAINT "payment_events_pkey" PRIMARY KEY ("payment_event_id"),
  CONSTRAINT "payment_events_status_check" CHECK ("processing_status" IN ('received', 'processed', 'ignored', 'failed')),
  CONSTRAINT "payment_events_payload_object_check" CHECK (jsonb_typeof("payload") = 'object'),
  CONSTRAINT "payment_events_payment_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("payment_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "customers_email_lower_uq" ON "customers" (lower("email"));
CREATE UNIQUE INDEX "customers_phone_present_uq" ON "customers" ("phone") WHERE "phone" IS NOT NULL;
CREATE UNIQUE INDEX "admins_email_uq" ON "admins" ("email");
CREATE UNIQUE INDEX "customer_authentication_provider_identity_uq" ON "customer_authentication" ("provider", "provider_user_id");
CREATE UNIQUE INDEX "customer_authentication_customer_provider_uq" ON "customer_authentication" ("customer_id", "provider");
CREATE INDEX "customer_authentication_customer_idx" ON "customer_authentication" ("customer_id");
CREATE UNIQUE INDEX "customer_addresses_one_default_uq" ON "customer_addresses" ("customer_id") WHERE "is_default" = true;
CREATE INDEX "customer_addresses_customer_idx" ON "customer_addresses" ("customer_id");
CREATE UNIQUE INDEX "categories_slug_uq" ON "categories" ("slug");
CREATE INDEX "categories_parent_category_id_idx" ON "categories" ("parent_category_id");
CREATE UNIQUE INDEX "products_slug_uq" ON "products" ("slug");
CREATE INDEX "products_category_active_idx" ON "products" ("category_id", "is_active");
CREATE UNIQUE INDEX "product_variants_sku_uq" ON "product_variants" ("sku");
CREATE INDEX "product_variants_product_active_idx" ON "product_variants" ("product_id", "is_active");
CREATE INDEX "product_images_product_order_idx" ON "product_images" ("product_id", "display_order");
CREATE UNIQUE INDEX "product_images_one_primary_uq" ON "product_images" ("product_id") WHERE "is_primary" = true;
CREATE UNIQUE INDEX "inventories_variant_id_uq" ON "inventories" ("variant_id");
CREATE INDEX "inventory_movements_variant_created_idx" ON "inventory_movements" ("variant_id", "created_at");
CREATE INDEX "inventory_movements_reference_idx" ON "inventory_movements" ("reference_type", "reference_id");
CREATE UNIQUE INDEX "carts_guest_token_uq" ON "carts" ("guest_token") WHERE "guest_token" IS NOT NULL;
CREATE UNIQUE INDEX "carts_one_active_customer_uq" ON "carts" ("customer_id") WHERE "status" = 'active' AND "customer_id" IS NOT NULL;
CREATE INDEX "carts_customer_status_idx" ON "carts" ("customer_id", "status");
CREATE UNIQUE INDEX "cart_items_cart_variant_uq" ON "cart_items" ("cart_id", "variant_id");
CREATE UNIQUE INDEX "orders_order_number_uq" ON "orders" ("order_number");
CREATE INDEX "orders_customer_created_desc_idx" ON "orders" ("customer_id", "created_at" DESC);
CREATE INDEX "orders_status_created_idx" ON "orders" ("order_status", "created_at");
CREATE INDEX "order_items_order_id_idx" ON "order_items" ("order_id");
CREATE UNIQUE INDEX "payments_transaction_code_present_uq" ON "payments" ("transaction_code") WHERE "transaction_code" IS NOT NULL;
CREATE INDEX "payments_checkout_request_id_idx" ON "payments" ("checkout_request_id");
CREATE INDEX "payments_order_created_idx" ON "payments" ("order_id", "created_at");
CREATE INDEX "delivery_zones_county_town_active_idx" ON "delivery_zones" ("county", "town", "is_active");
CREATE UNIQUE INDEX "deliveries_order_id_uq" ON "deliveries" ("order_id");
CREATE INDEX "deliveries_tracking_number_idx" ON "deliveries" ("tracking_number");
CREATE UNIQUE INDEX "store_settings_singleton_uq" ON "store_settings" ((true));
CREATE INDEX "order_status_history_order_created_idx" ON "order_status_history" ("order_id", "created_at");
CREATE UNIQUE INDEX "email_verification_tokens_hash_uq" ON "email_verification_tokens" ("token_hash");
CREATE INDEX "email_verification_tokens_customer_expiry_idx" ON "email_verification_tokens" ("customer_id", "expires_at");
CREATE UNIQUE INDEX "payment_events_provider_event_present_uq" ON "payment_events" ("provider", "provider_event_id") WHERE "provider_event_id" IS NOT NULL;
CREATE INDEX "payment_events_checkout_request_id_idx" ON "payment_events" ("checkout_request_id");
