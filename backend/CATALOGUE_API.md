# Product catalogue API

All endpoints are under `/api/v1`. Success responses use `{ "success": true, "data": ... }`; errors use the shared API error format. No database tables or columns were added.

## Public catalogue

| Method and path | Purpose |
|---|---|
| `GET /categories?is_active=true&roots=true` | Read categories and nested children; active categories by default |
| `GET /categories/:idOrSlug` | Read one active category |
| `GET /products` | Paginated active products |
| `GET /products/:idOrSlug` | Read an active product by UUID or slug |
| `GET /products/:productId/variants` | Read active variants and effective prices |
| `GET /products/:productId/images` | Read gallery images in primary/display order |

`GET /products` accepts `page` (default 1), `limit` (default 24, max 100), `search` or `q`, `category_id`, `category` (slug), `min_price`, `max_price`, `slug`, and `sort`. Sort values are `newest`, `featured`, `price-asc`, `price-desc`, `name`, `name-asc`, and `name-desc`. `featured` currently uses newest order because the existing Product model has no featured field.

Example:

```http
GET /api/v1/products?search=linen&category=women&min_price=1000&sort=price-asc&page=1&limit=12
```

The response contains `data.products` and `data.pagination`. Product entries use the existing storefront shape (`product_id`, `category_id`, `name`, `slug`, `base_price`, `is_active`, `category`, `product_images`, `product_variants`, `available_quantity`). Variant entries include `attributes`, `size`/`color` convenience values, `price`, `effective_price`, and available inventory counts. A missing inventory record reports no available stock.

## Administrator management

Every `/admin/categories` and `/admin/products` route requires the separate administrator cookie and a product management role (`product_manager`, `admin`, `administrator`, `super_admin`, or `super_administrator`). Customer cookies cannot authorize these routes.

| Method and path | Purpose |
|---|---|
| `GET /admin/categories` | Paginated category list and editor field metadata |
| `POST /admin/categories` | Create category (`name`, optional `slug`, `description`, `parent_category_id`, `is_active`) |
| `GET /admin/categories/:id` | Category details |
| `PATCH /admin/categories/:id` | Update category fields |
| `POST /admin/categories/:id/activate` or `/deactivate` | Change category visibility |
| `GET /admin/products` | Paginated product list and editor field metadata |
| `POST /admin/products` | Create (`name`, `category_id`, `base_price`, optional `slug`, `description`, `is_active`) |
| `GET /admin/products/:id` | Product details |
| `PATCH /admin/products/:id` | Update product fields |
| `POST /admin/products/:id/activate` or `/deactivate` | Change storefront visibility |
| `GET /admin/products/:productId/variants` | List variants |
| `POST /admin/products/:productId/variants` | Create variant (`sku`, `attributes` JSON object, optional `price`, `is_active`) |
| `GET /admin/products/:productId/variants/:variantId` | Get variant |
| `PATCH /admin/products/:productId/variants/:variantId` | Update variant |
| `GET /admin/products/:productId/images` | List product images |
| `POST /admin/products/:productId/images` | Add image metadata or upload multipart field `image` |
| `PATCH /admin/products/:productId/images/:imageId` | Edit image metadata, ordering, or primary status |
| `DELETE /admin/products/:productId/images/:imageId` | Remove image record, then attempt remote cleanup |
| `GET /admin/products/image-storage` | Report upload configuration and limits |

Example category body:

```json
{ "name": "Women", "slug": "women", "description": "Women's collection", "parent_category_id": null, "is_active": true }
```

Example product body:

```json
{ "name": "Linen Overshirt", "category_id": "00000000-0000-4000-8000-000000000000", "base_price": "7200.00", "description": "Relaxed linen overshirt", "is_active": true }
```

Category and product slugs are generated from names when omitted and collision-suffixed. Parent updates are checked against cycles. Prices are stored through Prisma Decimal fields and validated as non-negative values with up to two decimal places. The schema's existing partial unique index enforces one primary image per product.

## Images

Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to enable uploads. Uploads accept one JPEG, PNG, WebP, or AVIF image up to 5 MiB; content signatures are checked before Cloudinary upload. Without credentials, use `image_url` and optional `cloudinary_public_id` metadata pointing at an already-hosted image. Image binaries are never stored in PostgreSQL. Database image deletion happens before best-effort Cloudinary cleanup so a remote image is not deleted ahead of a failed database change.

## Verification

Run `npm test` from `backend`. Catalogue helper tests cover slug normalization and variant price/stock response mapping. HTTP and PostgreSQL-backed tests still require the backend dependencies and a configured database.
