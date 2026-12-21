import { AppError } from '../utils/AppError.js';

export const slugify = (value) => value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 190) || 'item';

export async function uniqueSlug(model, source, currentId) {
  const base = slugify(source);
  for (let index = 0; index < 100; index += 1) {
    const slug = index ? `${base}-${index + 1}`.slice(0, 200) : base;
    const found = await model.findUnique({ where: { slug } });
    if (!found || found.productId === currentId || found.categoryId === currentId) return slug;
  }
  throw new AppError(409, 'SLUG_UNAVAILABLE', 'A unique URL slug could not be generated.');
}

export const imageDto = (image) => ({ image_id: image.imageId, product_id: image.productId, image_url: image.imageUrl, cloudinary_public_id: image.cloudinaryPublicId, alt_text: image.altText, display_order: image.displayOrder, is_primary: image.isPrimary, created_at: image.createdAt });
export const variantDto = (variant, includeInventory = false) => ({ variant_id: variant.variantId, product_id: variant.productId, sku: variant.sku, attributes: variant.attributes, size: variant.attributes?.size ?? variant.attributes?.Size ?? null, color: variant.attributes?.color ?? variant.attributes?.colour ?? variant.attributes?.Color ?? variant.attributes?.Colour ?? null, price: variant.price === null ? null : String(variant.price), effective_price: String(variant.price ?? variant.product?.basePrice ?? 0), is_active: variant.isActive, ...(includeInventory && variant.inventory ? { inventory: { quantity_available: variant.inventory.quantityAvailable, quantity_reserved: variant.inventory.quantityReserved, available_quantity: Math.max(0, variant.inventory.quantityAvailable - variant.inventory.quantityReserved) } } : {}), created_at: variant.createdAt, updated_at: variant.updatedAt });
export const categoryDto = (category, children = false) => ({ category_id: category.categoryId, parent_category_id: category.parentCategoryId, name: category.name, slug: category.slug, description: category.description, is_active: category.isActive, created_at: category.createdAt, updated_at: category.updatedAt, ...(children ? { children: (category.children ?? []).map((item) => categoryDto(item)) } : {}) });
export function productDto(product, { includeInactiveChildren = false } = {}) {
  const variants = product.variants ?? [];
  const images = product.images ?? [];
  return { product_id: product.productId, category_id: product.categoryId, name: product.name, slug: product.slug, description: product.description, base_price: String(product.basePrice), is_active: product.isActive, created_at: product.createdAt, updated_at: product.updatedAt,
    category: product.category ? categoryDto(product.category) : null,
    product_images: images.map(imageDto),
    product_variants: variants.map((variant) => variantDto({ ...variant, product }, true)),
    available_quantity: variants.reduce((sum, variant) => sum + Math.max(0, (variant.inventory?.quantityAvailable ?? 0) - (variant.inventory?.quantityReserved ?? 0)), 0),
    ...(product.creator ? { created_by: { admin_id: product.creator.adminId, full_name: product.creator.fullName } } : {}),
    ...(includeInactiveChildren ? {} : {}) };
}

export function translateUnique(error, fallback = 'A record with those details already exists.') {
  if (error?.code === 'P2002') throw new AppError(409, 'DUPLICATE_VALUE', fallback);
  if (error?.code === 'P2003') throw new AppError(400, 'INVALID_REFERENCE', 'The selected related record does not exist.');
  throw error;
}
