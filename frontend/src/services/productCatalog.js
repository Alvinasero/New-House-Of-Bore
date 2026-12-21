import demoProducts from '../data/products.js';
import api, { safeApiErrorMessage } from './api.js';

export const isCatalogApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());

function unwrapList(body, key) {
  const result = body?.data ?? body;
  const entries = Array.isArray(result) ? result : result?.[key] ?? result?.items;
  if (!Array.isArray(entries)) throw new Error(`Catalogue services returned an invalid ${key} response.`);
  return entries;
}
const isPublished = (product) => product?.is_active === true || product?.is_active === 1 || product?.is_active === 'true';

export function normalizeProduct(product) {
  const images = [...(product?.product_images ?? product?.images ?? [])].sort((a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || Number(a.display_order ?? 0) - Number(b.display_order ?? 0));
  const variants = product?.product_variants ?? product?.variants ?? [];
  const category = product?.category ?? product?.category_name ?? '';
  const image = images[0]?.image_url ?? product?.image_url ?? product?.image ?? '';
  return {
    ...product,
    is_demo: Boolean(product?.is_demo),
    category: typeof category === 'string' ? category : category?.name ?? '',
    product_images: images,
    product_variants: variants.map((variant) => ({ ...variant, inventories: variant.inventories ?? (variant.inventory ? [variant.inventory] : []) })),
    image,
    alt: images[0]?.alt ?? product?.alt ?? product?.name ?? '',
    priceKes: product?.base_price,
  };
}

/** Live products are never silently replaced with demo records after a configured API fails. */
export async function getProducts({ signal } = {}) {
  if (!isCatalogApiConfigured) return import.meta.env.DEV ? demoProducts.filter((product) => product.is_active).map((product) => ({ ...product, is_demo: true })) : [];
  try {
    const response = await api.get('/products', { params: { is_active: true, page: 1, limit: 100 }, signal, headers: { 'Cache-Control': 'no-cache' } });
    const firstPage = unwrapList(response.data, 'products');
    const pageCount = Math.max(1, Number(response.data?.data?.pagination?.total_pages) || 1);
    const products = [...firstPage];
    for (let page = 2; page <= pageCount; page += 1) {
      const next = await api.get('/products', { params: { is_active: true, page, limit: 100 }, signal, headers: { 'Cache-Control': 'no-cache' } });
      products.push(...unwrapList(next.data, 'products'));
    }
    return products.filter(isPublished).map((product) => normalizeProduct({ ...product, is_demo: false }));
  } catch (error) {
    if (error.code === 'ERR_CANCELED') throw error;
    throw new Error(safeApiErrorMessage(error, 'We could not load the current catalogue. Please try again.'));
  }
}

export async function getProductBySlug(slug, { signal } = {}) {
  if (!isCatalogApiConfigured) {
    if (!import.meta.env.DEV) return null;
    return demoProducts.find((product) => product.is_active && product.slug === slug) ? { ...demoProducts.find((product) => product.is_active && product.slug === slug), is_demo: true } : null;
  }
  try {
    const response = await api.get('/products', { params: { slug, is_active: true, limit: 1 }, signal, headers: { 'Cache-Control': 'no-cache' } });
    return unwrapList(response.data, 'products').filter(isPublished).map((product) => normalizeProduct({ ...product, is_demo: false })).find((product) => product.slug === slug) ?? null;
  } catch (error) {
    if (error.code === 'ERR_CANCELED') throw error;
    throw new Error(safeApiErrorMessage(error, 'We could not load this product right now.'));
  }
}

export function getAvailableQuantity(variant) {
  return (variant?.inventories ?? []).reduce(
    (sum, inventory) => sum + Math.max(0, Number(inventory.quantity_available) - Number(inventory.quantity_reserved)), 0,
  );
}

export function getProductImages(product, color) {
  const images = [...(product?.product_images ?? [])].sort((a, b) => a.display_order - b.display_order);
  const colorImages = images.filter((image) => image.color === color);
  const generalImages = images.filter((image) => !image.color);
  return colorImages.length ? colorImages : generalImages.length ? generalImages : images;
}

export function getProductCategoryName(product) {
  const category = product?.category ?? product?.category_name;
  return typeof category === 'string' ? category : category?.name ?? '';
}

export function getRelatedProducts(products, currentProduct, limit = 4) {
  return products
    .filter((product) => product.is_active && product.product_id !== currentProduct?.product_id)
    .sort((a, b) => Number(a.category_id !== currentProduct?.category_id) - Number(b.category_id !== currentProduct?.category_id) || a.featured_rank - b.featured_rank)
    .slice(0, limit);
}

export function getProductFacets(products) {
  const unique = (values) => [...new Set(values.filter(Boolean))];
  const prices = products.map((product) => Number(product.base_price)).filter(Number.isFinite);
  return {
    categories: unique(products.map(getProductCategoryName)).sort((a, b) => a.localeCompare(b)),
    sizes: unique(products.flatMap((product) => (product.product_variants ?? []).filter((variant) => variant.is_active).map((variant) => variant.size))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    colours: unique(products.flatMap((product) => (product.product_variants ?? []).filter((variant) => variant.is_active).map((variant) => variant.color))).sort((a, b) => a.localeCompare(b)),
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

function productMatchesFilters(product, filters) {
  const categoryMatch = !filters.categories.length
    || filters.categories.some((category) => category.toLowerCase() === getProductCategoryName(product).toLowerCase());
  const price = Number(product.base_price);
  const min = filters.minPrice === '' ? null : Number(filters.minPrice);
  const max = filters.maxPrice === '' ? null : Number(filters.maxPrice);
  const minMatch = min === null || !Number.isFinite(min) || price >= min;
  const maxMatch = max === null || !Number.isFinite(max) || price <= max;

  const matchingVariants = (product.product_variants ?? []).filter((variant) => {
    if (!variant.is_active) return false;
    const sizeMatch = !filters.sizes.length || filters.sizes.includes(variant.size);
    const colourMatch = !filters.colours.length || filters.colours.includes(variant.color);
    return sizeMatch && colourMatch;
  });
  const variantMatch = matchingVariants.length > 0;
  const relevantInventory = matchingVariants.flatMap((variant) => variant.inventories ?? []);
  const hasInventory = relevantInventory.length > 0;
  const totalAvailable = relevantInventory.reduce((sum, inventory) => sum + Math.max(0, Number(inventory.quantity_available) - Number(inventory.quantity_reserved)), 0);
  const availabilityMatch = filters.availability === 'all'
    || (hasInventory && filters.availability === 'in-stock' && totalAvailable > 0)
    || (hasInventory && filters.availability === 'out-of-stock' && totalAvailable === 0);

  const query = filters.search.trim().toLocaleLowerCase();
  const searchable = [product.name, getProductCategoryName(product), product.description,
    ...(product.product_variants ?? []).flatMap((variant) => [variant.sku, variant.color, variant.size])];
  const searchMatch = !query || searchable.some((value) => String(value ?? '').toLocaleLowerCase().includes(query));

  return categoryMatch && minMatch && maxMatch && variantMatch && availabilityMatch && searchMatch;
}

export function filterAndSortProducts(products, filters, sortBy = 'featured') {
  const result = products.filter((product) => productMatchesFilters(product, filters));
  const sorters = {
    featured: (a, b) => a.featured_rank - b.featured_rank,
    newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
    'price-asc': (a, b) => a.base_price - b.base_price,
    'price-desc': (a, b) => b.base_price - a.base_price,
    'name-asc': (a, b) => a.name.localeCompare(b.name),
    'name-desc': (a, b) => b.name.localeCompare(a.name),
  };
  return result.sort(sorters[sortBy] ?? sorters.featured);
}

/** In-memory search adapter. It can be replaced with debounced API search without changing the UI. */
export function searchProducts(products, query, limit = Infinity) {
  const filters = { categories: [], sizes: [], colours: [], minPrice: '', maxPrice: '', availability: 'all', search: query };
  return filterAndSortProducts(products, filters, 'featured').slice(0, limit);
}
