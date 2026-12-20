# Planned API route modules

This directory records the next business-route boundaries. Modules are not mounted until they have real validated handlers and authorization:

- `auth` — customer session, login, registration, logout, and password recovery.
- `customers` — current customer profile, addresses, and customer-owned orders.
- `products` and `categories` — published catalogue/search and administrative catalogue operations.
- `cart` — optional server persistence for guest/customer carts.
- `checkout` and `orders` — delivery quotes, promotion validation, order creation and confirmation.
- `payments` — configured methods, idempotent initiation, provider return/callback verification.
- `deliveries` — zones, rates, order delivery, and tracking.
- `admin` — admin session, dashboard, guarded resource operations, exports, and audit events.

See [`../../FRONTEND_REQUIREMENTS.md`](../../FRONTEND_REQUIREMENTS.md) for the exact existing frontend contracts. The initial API currently exposes only `/health` and `/ready`.
