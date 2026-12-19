import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addCartItem, createGuestCartId, getAvailableQuantity, getCartItemCount, getCartSubtotal, readStoredCart } from '../services/cartService.js';

const CartContext = createContext({ items: [], itemCount: 0, subtotal: 0, addItem: () => ({ ok: false }), setItemQuantity: () => ({ ok: false }), removeItem: () => {}, clearCart: () => {} });
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const [storedCart] = useState(() => readStoredCart());
  const [cartId] = useState(() => storedCart?.cart_id ?? createGuestCartId());
  const [items, setItems] = useState(() => storedCart?.items ?? []);

  useEffect(() => {
    try { localStorage.setItem('house-of-bore-cart-v1', JSON.stringify({ version: 1, cart_id: cartId, status: 'active', items })); } catch { /* Storage can be unavailable in private browsing. */ }
  }, [cartId, items]);

  const addItem = useCallback((item) => {
    const result = addCartItem(items, { ...item, cart_id: cartId, cart_item_id: items.find((entry) => entry.variant_id === item.variant_id)?.cart_item_id ?? createGuestCartId() });
    setItems(result.items);
    return result?.added ? { ok: true, added: result.added, available: result.available } : { ok: false, available: result?.available ?? 0 };
  }, [cartId, items]);

  const setItemQuantity = useCallback((cartItemId, quantity) => {
    const item = items.find((entry) => entry.cart_item_id === cartItemId);
    if (!item) return { ok: false, available: 0 };
    const requested = Math.floor(Number(quantity));
    const stock = getAvailableQuantity(item.variant_id, item.available_quantity);
    if (!Number.isFinite(requested) || requested < 1) return { ok: false, available: stock };
    if (requested > stock && requested >= Number(item.quantity)) return { ok: false, available: stock, requested };
    setItems((current) => current.map((entry) => entry.cart_item_id === cartItemId ? { ...entry, quantity: requested } : entry));
    return { ok: true, available: stock };
  }, [items]);

  const removeItem = useCallback((cartItemId) => setItems((current) => current.filter((item) => item.cart_item_id !== cartItemId)), []);
  const clearCart = useCallback(() => setItems([]), []);
  const value = useMemo(() => ({ items, itemCount: getCartItemCount(items), subtotal: getCartSubtotal(items), addItem, setItemQuantity, removeItem, clearCart }), [items, addItem, setItemQuantity, removeItem, clearCart]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
