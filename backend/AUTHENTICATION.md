# Authentication API

All routes are under `/api/v1`. JSON responses use `{ "success": true, "data": ... }`; errors use the shared error envelope. Browser clients must send credentials. Customer and administrator sessions use separate HttpOnly cookies; cookies are Secure in production and SameSite=Lax.

## Customer

| Method and path | Body | Access | Response data |
|---|---|---|---|
| `POST /auth/register` | `first_name`, `last_name`, `email`, optional `phone`, `password`, `confirm_password` | Public | `{ customer, verification_email_sent }`; creates customer session |
| `POST /auth/login` | `email`, `password` | Public, rate limited | `{ customer }`; creates customer session |
| `GET /auth/session` | — | Customer | `{ customer }` |
| `POST /auth/logout` | — | Public | `{ logged_out }`; clears customer cookie |
| `POST /auth/google` | `id_token` | Public, rate limited | `{ customer }`; Google ID token is verified server side |
| `POST /auth/google/link` | `id_token` | Customer | `{ linked }`; identity is attached only to the signed-in customer |
| `POST /auth/verify-email` | `token` | Public | `{ email_verified }`; token is single use and expires in 24 hours |
| `POST /auth/verification/resend` | — | Customer | `{ verification_email_sent }` |
| `PATCH /auth/password` | `current_password`, `new_password`, `confirm_password` | Customer | `{ password_changed }` |
| `GET /customers/me` | — | Customer | `{ customer }` |
| `PATCH /customers/me` | optional `first_name`, `last_name`, `phone`, `email` | Customer | `{ customer, verification_email_sent? }` |

Customer objects contain `customer_id`, `first_name`, `last_name`, `email`, `phone`, `email_verified`, `account_status`, and `created_at` only.

## Administrator

| Method and path | Body | Access | Response data |
|---|---|---|---|
| `POST /admin/auth/login` | `email`, `password` | Public, rate limited | `{ admin }`; creates a separate admin cookie |
| `GET /admin/auth/session` | — | Admin | `{ admin }` |
| `POST /admin/auth/logout` | — | Public | `{ logged_out }`; clears admin cookie |

Admin objects contain `admin_id`, `full_name`, `email`, `role`, `account_status`, and derived `permissions`. Customer tokens cannot satisfy administrator middleware. No public admin registration route exists. Create admins from the backend directory with `HOB_ADMIN_PASSWORD` set only in the process environment, then run `node src/scripts/provisionAdmin.js`; the script stores a bcrypt hash and never accepts a password command-line argument.

## Configuration

Set `SESSION_SECRET` to at least 32 random characters. Set `GOOGLE_CLIENT_ID` for Google sign-in. To send verification emails configure `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, and `EMAIL_FROM`. Without mail configuration, registration still creates a hashed verification token and reports `verification_email_sent: false`; configure mail before relying on delivery. Tokens are never returned or logged.

Session table is not present in the existing data dictionary, so these sessions are short lived signed cookies. Clearing a cookie on logout cannot revoke a previously copied token before expiry. Each authenticated request rechecks the account status in PostgreSQL.

Customer address routes and password recovery remain outside this auth implementation. The existing frontend's address and forgot-password calls need their respective API work before those flows can succeed.
