CREATE TABLE "notification_preferences" (
  "customer_id" UUID NOT NULL,
  "email_enabled" BOOLEAN NOT NULL DEFAULT true,
  "sms_enabled" BOOLEAN NOT NULL DEFAULT false,
  "whatsapp_enabled" BOOLEAN NOT NULL DEFAULT false,
  "sms_consent_at" TIMESTAMPTZ(6),
  "whatsapp_consent_at" TIMESTAMPTZ(6),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("customer_id"),
  CONSTRAINT "notification_preferences_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "notifications" (
  "notification_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "event_type" VARCHAR(60) NOT NULL,
  "channel" VARCHAR(20) NOT NULL,
  "idempotency_key" VARCHAR(200) NOT NULL,
  "recipient" VARCHAR(255) NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
  "provider_reference" VARCHAR(200),
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  "next_attempt_at" TIMESTAMPTZ(6),
  "failure_reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sent_at" TIMESTAMPTZ(6),
  "delivered_at" TIMESTAMPTZ(6),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("notification_id"),
  CONSTRAINT "notifications_idempotency_key_key" UNIQUE ("idempotency_key"),
  CONSTRAINT "notifications_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "notifications_queue_idx" ON "notifications"("status", "next_attempt_at");
CREATE INDEX "notifications_customer_created_idx" ON "notifications"("customer_id", "created_at");