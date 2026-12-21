# Shopping cart API

All endpoints use `/api/v1`, return `{ "success": true, "data": ... }`, and use the shared error envelope on failure. Request bodies are JSON unless stated otherwise.

## Guest carts

| Method and path | Request | Result |
|---|---|---|
| `GET /cart/guest` or `POST /cart/guest` | — | Retrieve or create the caller's guest cart |
| `POST /cart/guest/items` | `{ "variant_id": "UUID", "quantity": 1 }` | Add quantity or increment the existing variant line |
| `PATCH /cart/guest/items/:itemId` | `{ "quantity": 2 }` | Set item quantity |
| `DELETE /cart/guest/items/:itemId` | — | Remove one line |
| `DELETE /cart/guest/items` | — | Clear all lines |

The API creates a 256-bit random token, stores only its SHA-256 hash in `carts.guest_token`, and sends the raw value only as the HttpOnly `hob_guest_cart` cookie. The cookie is Secure in production, SameSite=Lax, and expires after 30 days. Each active guest-cart request renews the expiry. The API never accepts a cart ID as ownership proof.

## Customer carts

All customer routes require the customer authentication cookie and derive `customer_id` from the verified session. Clients cannot choose the cart or customer ID.

| Method and path | Request | Result |
|---|---|---|
| `GET /cart` | — | Retrieve or create the customer's active cart |
| `POST /cart/items` | `{ "variant_id": "UUID", "quantity": 1 }` | Add quantity or increment the existing variant line |
| `PATCH /cart/items/:itemId` | `{ "quantity": 2 }` | Set item quantity |
| `DELETE /cart/items/:itemId` | — | Remove one line |
| `DELETE /cart/items` | — | Clear all lines |
| `POST /cart/merge` | — | Merge the caller's guest cart into their customer cart |

## Cart response

Each successful operation returns `data.cart` with `cart_id`, `status`, `ownership_type`, `items`, `item_count`, `subtotal`, `currency` (`KES`), and `expires_at`. Each item includes product name/slug/image, variant ID/SKU/attributes, quantity, current effective `unit_price`, decimal-safe `line_total`, current available quantity, and `is_available`. Effective price uses the variant price override when present and otherwise the current product base price. The database Decimal is converted to cents with integer arithmetic; the server never accepts client prices.

## Stock and merging

Quantities must be integers from 1 through 99. The server checks that product, category, and variant are active and that current available inventory (`quantity_available - quantity_reserved`) covers the total line quantity. Cart operations do not reserve or deduct stock. Add/update/remove/clear/merge operations use serializable transactions with bounded retry handling where concurrency can affect quantities.

When a customer signs in, the frontend calls `POST /cart/merge`. The merge combines matching variants, checks all resulting quantities, then marks the guest cart `converted` in the same transaction. If any item is inactive or short on stock, the transaction makes no changes and returns `409 CART_MERGE_CONFLICT` with SKU, requested quantity, available quantity, and a reason for each conflict. The guest cookie remains available until a successful merge.

Guest carts expire after 30 days of inactivity. Requests lazily mark overdue guest carts expired. For scheduled cleanup, configure a task to run `npm run cart:expire-guests`. Customer carts do not expire automatically. Converted and expired carts are retained; their guest tokens remain hashed in the cart record to preserve the data dictionary's exactly-one-owner check.

## Errors and limits

- `400 VALIDATION_ERROR` or `INVALID_QUANTITY`: malformed variant/quantity or quantity outside 1–99.
- `404 CART_UNAVAILABLE`, `CART_ITEM_NOT_FOUND`, or `VARIANT_NOT_FOUND`: unavailable or unowned resource; cart IDs are not exposed as an access path.
- `409 PRODUCT_UNAVAILABLE`, `OUT_OF_STOCK`, `INSUFFICIENT_STOCK`, or `CART_MERGE_CONFLICT`: current catalogue/stock state prevents the operation.
- Cart endpoints are rate limited to 60 requests per minute per client IP, in addition to the API-wide limit.

The frontend uses credentials-enabled requests. Guest ownership stays in the HttpOnly cookie; item quantities and display data are returned from the server. Existing local cart entries are migrated by submitting only variant IDs and quantities, so stored prices are ignored. Invalid or unavailable legacy entries are retained locally and reported to the shopper.

Run cart service tests with `node --test tests/cart-service.test.js` from `backend`; run the full suite with `npm test` after backend dependencies are installed.
