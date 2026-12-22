CREATE TABLE "password_reset_tokens" (
  "token_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "token_hash" VARCHAR(255) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("token_id"),
  CONSTRAINT "password_reset_tokens_hash_uq" UNIQUE ("token_hash"),
  CONSTRAINT "password_reset_tokens_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "password_reset_tokens_customer_expiry_idx" ON "password_reset_tokens"("customer_id", "expires_at");
