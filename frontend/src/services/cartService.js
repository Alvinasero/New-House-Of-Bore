import demoProducts from '../data/products.js';

export const CART_STORAGE_KEY = 'house-of-bore-cart-v1';

export function getAvailableQuantity(variantId, knownQuantity) {
  if (knownQuantity !== null && knownQuantity !== undefined && Number.isFinite(Number(knownQuantity))) return Math.max(0, Number(knownQuantity));
  const variant = demoProducts.flatMap((product) => product.product_variants ?? []).find((entry) => entry.variant_id === variantId);
  return (variant?.inventories ?? []).reduce((sum, inventory) => sum + Math.max(0, Number(inventory.quantity_available) - Number(inventory.quantity_reserved)), 0);
}

export function addCartItem(items, item) {
  const existing = items.find((entry) => entry.variant_id === item.variant_id);
  const stock = getAvailableQuantity(item.variant_id, item.available_quantity);
  const currentQuantity = existing?.quantity ?? 0;
  const requestedQuantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
  const acceptedQuantity = Math.min(requestedQuantity, Math.max(0, stock - currentQuantity));
  if (!acceptedQuantity) return { items, added: 0, available: Math.max(0, stock - currentQuantity) };
  if (existing) {
    return {
      items: items.map((entry) => entry.cart_item_id === existing.cart_item_id ? { ...entry, quantity: currentQuantity + acceptedQuantity, available_quantity: stock } : entry),
      added: acceptedQuantity,
      available: stock - currentQuantity - acceptedQuantity,
    };
  }
  return { items: [...items, { ...item, available_quantity: stock, quantity: acceptedQuantity }], added: acceptedQuantity, available: stock - acceptedQuantity };
}

export function getCartItemCount(items) {
  return items.reduce((count, item) => count + Math.max(0, Number(item.quantity) || 0), 0);
}

export function getCartSubtotal(items) {
  return items.reduce((sum, item) => sum + (Number(item.unit_price) || 0) * (Number(item.quantity) || 0), 0);
}

export function getCartVariantQuantity(items, variantId) {
  return items.find((item) => item.variant_id === variantId)?.quantity ?? 0;
}

export function getRemainingVariantQuantity(stockQuantity, items, variantId) {
  return Math.max(0, stockQuantity - getCartVariantQuantity(items, variantId));
}

export function createGuestCartId() {
  return globalThis.crypto?.randomUUID?.() ?? `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function readStoredCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || 'null');
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return null;
    return {
      cart_id: typeof parsed.cart_id === 'string' ? parsed.cart_id : createGuestCartId(),
      status: 'active',
      items: parsed.items.filter((item) => item && typeof item.variant_id === 'string' && Number.isInteger(item.quantity) && item.quantity > 0)
        .map((item) => {
          const currentKnownQuantity = getAvailableQuantity(item.variant_id, item.available_quantity);
          return { ...item, available_quantity: currentKnownQuantity, quantity: currentKnownQuantity > 0 ? Math.min(item.quantity, currentKnownQuantity) : item.quantity };
        }),
    };
  } catch {
    return null;
  }
}
