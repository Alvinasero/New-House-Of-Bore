const primaryCategoryKeys = new Set(['men', 'women', 'shoes', 'accessories']);

const categoryKey = (value) => String(value ?? '')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export function isPrimaryNavigationCategory(category) {
  const route = String(category?.to ?? '').split('?')[0].replace(/\/$/, '').toLowerCase();
  const routeKey = route.split('/').filter(Boolean).at(-1) ?? '';
  return [category?.slug, category?.name, routeKey].some((value) => primaryCategoryKeys.has(categoryKey(value)));
}
