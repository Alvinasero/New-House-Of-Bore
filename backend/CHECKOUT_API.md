# Checkout, orders, and delivery addresses

All endpoints use `/api/v1`. Checkout, saved addresses, and customer orders require the verified customer HttpOnly cookie. A customer ID or cart ID supplied by the browser is never used to establish ownership. Public delivery-zone reads return active zones only.

## Delivery zones and summary

| Method and path | Request | Response |
|---|---|---|
| `GET /delivery-zones?county=...&town=...` | Optional county/town filters | `data.zones` with IDs, display name, location, and database fee |
| `GET /delivery-zones/:id` | Active zone UUID | `data.zone` |
| `GET /checkout/summary?delivery_zone_id=...` | Optional active zone ID | Server-priced items, subtotal, optional delivery fee, total, KES |

Town-specific active zones are preferred; county-wide zones are returned when there is no town-specific match. A location with no configured zone receives no invented fee. The order endpoint checks that the selected zone matches the validated address.

## Checkout

`POST /checkout` accepts an authenticated customer session and this body:

```json
{
  "delivery_zone_id": "00000000-0000-4000-8000-000000000000",
  "delivery_address_id": "00000000-0000-4000-8000-000000000001",
  "delivery_address": {
    "recipient_name": "Amina Otieno",
    "phone": "0712 345 678",
    "county": "Nairobi",
    "town": "Nairobi",
    "area": "Westlands",
    "address_details": "Apartment 4, Riverside Drive",
    "delivery_instructions": "Call on arrival"
  },
  "payment_method": "mpesa",
  "payment_phone": "+254712345678"
}
```

`delivery_address_id` is optional. When present it must belong to the signed-in customer; the server uses its saved recipient/address details and accepts only the optional order-specific instructions from the submitted address object. Otherwise, the submitted address is validated directly. Kenyan local mobile formats and E.164 international numbers are normalized to E.164.

The server reads the caller's active cart and current product, variant, price, and inventory rows. The request must not send prices, totals, or cart items. It recalculates exact decimal amounts using integer cents from Prisma Decimal values, takes the selected zone fee from PostgreSQL, and creates one order, order-item snapshots, a delivery record, and a pending payment record in one serializable transaction. The order starts `pending`/`unpaid`; the payment record is `pending`, stores the selected method and amount, and uses provider marker `unconfigured` until the separate payment integration assigns a real provider. No payment provider is contacted and inventory is not changed. The transaction converts the active cart only after the records are ready. Repeated/concurrent submissions cannot create a second order from that cart.

Success is `201` with `data.order`, including `order_id`, `order_number`, subtotal, delivery fee, total, status, payment status/method, immutable delivery-address snapshot, order-item snapshots, and delivery status.

## Saved addresses

| Method and path | Purpose |
|---|---|
| `GET /customers/me/addresses` | List only the signed-in customer's saved addresses |
| `POST /customers/me/addresses` | Save an address (`recipient_name`, `phone`, `county`, `town`, optional `area`, `address_details`, optional `is_default`) |
| `PUT /customers/me/addresses/:addressId` | Update an owned address |
| `DELETE /customers/me/addresses/:addressId` | Delete an owned address |

The existing `customer_addresses` fields are reused. Street, building, and apartment details are kept in `address_details`; delivery instructions remain order-specific because the table has no such column. Orders copy an address JSONB snapshot, so subsequent address edits do not change historical orders.

## Customer orders

| Method and path | Purpose |
|---|---|
| `GET /orders?page=1&limit=10` | Paginated signed-in customer's order history |
| `GET /orders/:orderId` | Read an owned order by UUID or order number |
| `GET /orders/:orderNumber/confirmation` | Read an owned order for the existing confirmation page |
| `GET /customers/me/orders` | Frontend-compatible order history alias |
| `GET /customers/me/orders/:orderId` | Frontend-compatible order detail alias |

Order queries always include the authenticated customer's ID. An order belonging to another customer returns the same not-found response as a missing order.

## Errors and payment boundary

- `401 AUTH_REQUIRED`: customer session missing or expired.
- `400 VALIDATION_ERROR`, `DELIVERY_ZONE_UNAVAILABLE`, or `DELIVERY_ZONE_MISMATCH`: invalid address, payment preference, or zone.
- `409 CART_EMPTY`, `PRODUCT_UNAVAILABLE`, `INSUFFICIENT_STOCK`, or `CART_ALREADY_CHECKED_OUT`: current cart/catalogue/stock/lifecycle prevents submission.
- `404 ADDRESS_NOT_FOUND` or `ORDER_NOT_FOUND`: record not owned by the current customer or unavailable.

Checkout submission is limited to 8 attempts per 15 minutes per client IP. This phase does not initiate/verify M-PESA, card, or PayPal payments; does not deduct stock; and does not implement order cancellation, fulfilment, or delivery tracking updates. Stock must be checked and changed transactionally in the future verified-payment flow.

The storefront checkout requires `VITE_API_BASE_URL` and a working customer session. Set `VITE_PAYMENT_API_ENABLED=true` only after configuring this backend's Daraja credentials. No schema or migration change was needed for checkout or Daraja; existing order, order-item, delivery, payment, payment-event, inventory, customer-address, cart, and delivery-zone structures are used.

Run checkout pricing tests with `node --test tests/checkout-pricing.test.js`; full HTTP/database verification requires installed backend dependencies, generated Prisma client, and configured PostgreSQL.

## M-PESA endpoints

`POST /payments/mpesa/stk-push` accepts `{ "orderId": "<owned-order-uuid>", "phoneNumber": "0712345678" }`; it does not accept a client amount. It creates a Daraja payment attempt and returns its safe status and references. If the provider request is ambiguous, the attempt becomes `reconciliation_required` and cannot be retried automatically.

`GET /payments/order/:orderId` returns the owned order and latest Daraja attempt; the route accepts an owned order UUID or order number. `GET /payments/:paymentId` returns a safe payment and order view. `POST /payments/mpesa/callback` is public for Safaricom delivery. It stores sanitized callback details, deduplicates by checkout request ID, checks the Daraja STK query result, and matches the callback amount, phone and merchant request reference. There is no assumed callback signature.

On verified success, the handler locks the payment, order, and inventory rows. It checks all quantities before changing any stock, then deducts inventory and creates `stock_sold` movements in the same transaction as payment success and order confirmation. A repeated callback cannot deduct twice. If stock is insufficient or callback/query results conflict, payment/order enter `reconciliation_required`; no partial stock changes are committed. No automatic refund is attempted.

Configure `DARAJA_ENVIRONMENT=sandbox`, `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, `DARAJA_SHORTCODE`, `DARAJA_PASSKEY`, and a reachable `DARAJA_CALLBACK_URL` in backend `.env`. Optional `DARAJA_TRANSACTION_TYPE`, `DARAJA_ACCOUNT_REFERENCE`, and `DARAJA_TRANSACTION_DESCRIPTION` have defaults. Production requires live Safaricom credentials and HTTPS callback configuration. Mocked Daraja service checks run with `node --test tests/daraja-client.test.js`; PostgreSQL transaction checks require a generated Prisma client and local database.
