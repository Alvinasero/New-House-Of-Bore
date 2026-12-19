import api, { safeApiErrorMessage } from './api.js';
import demoCategories from '../data/categories.js';

export const isCategoryApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());
let categoriesCache = null;
let categoriesCachedAt = 0;
let categoriesRequest = null;
export function getDemoCategories() { return demoCategories.map((category) => ({ ...category, is_demo: true })); }

function normalizeCategory(category, index) {
  const name = category?.name ?? category?.category_name ?? '';
  const slug = category?.slug ?? name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const known = demoCategories.find((item) => item.name.toLowerCase() === name.toLowerCase() || item.to.slice(1) === slug);
  const canonical = { men: '/men', women: '/women', shoes: '/shoes', accessories: '/accessories' }[slug];
  return { ...known, ...category, name, slug, label: category?.description ?? known?.label ?? 'Explore the collection', image: category?.image_url ?? category?.image ?? known?.image ?? '', alt: category?.image_alt ?? known?.alt ?? name, to: canonical ?? `/shop?category=${encodeURIComponent(name)}`, is_demo: false, display_order: Number(category?.display_order ?? index) };
}
const isActiveCategory = (category) => category?.is_active === true || category?.is_active === 1 || category?.is_active === 'true';

async function loadCategories() {
  if (!isCategoryApiConfigured) return import.meta.env.DEV ? getDemoCategories() : [];
  try {
    const response = await api.get('/categories', { params: { is_active: true } });
    const result = response.data?.data ?? response.data;
    const categories = Array.isArray(result) ? result : result?.categories ?? result?.items;
    if (!Array.isArray(categories)) throw new Error('Category services returned an invalid response.');
    return categories.filter(isActiveCategory).map(normalizeCategory).sort((a, b) => a.display_order - b.display_order);
  } catch (error) {
    if (error.code === 'ERR_CANCELED') throw error;
    throw new Error(safeApiErrorMessage(error, 'We could not load current store categories.'));
  }
}

export async function getCategories() {
  if (categoriesCache && Date.now() - categoriesCachedAt < 15000) return categoriesCache;
  if (!categoriesRequest) categoriesRequest = loadCategories().then((categories) => { categoriesCache = categories; categoriesCachedAt = Date.now(); return categories; }).finally(() => { categoriesRequest = null; });
  return categoriesRequest;
}
