import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { addCartItem, cartApi, createGuestCartId, getAvailableQuantity, getCartItemCount, getCartSubtotal, isCartApiConfigured, readStoredCart } from '../services/cartService.js';

const CartContext = createContext({ items: [], itemCount: 0, subtotal: 0, isLoading: false, cartError: '', refreshCart: async () => {}, addItem: () => ({ ok: false }), setItemQuantity: () => ({ ok: false }), removeItem: () => {}, clearCart: () => {} });
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { customer, isLoading: authLoading } = useAuth();
  const isCustomerCart = Boolean(customer?.customer_id);
  const [storedCart] = useState(() => readStoredCart());
  const [cartId] = useState(() => storedCart?.cart_id ?? createGuestCartId());
  const [items, setItems] = useState(() => isCartApiConfigured ? [] : storedCart?.items ?? []);
  const [serverSubtotal, setServerSubtotal] = useState(null);
  const [isLoading, setIsLoading] = useState(isCartApiConfigured);
  const [cartError, setCartError] = useState('');
  const didSyncLegacyCart = useRef(false);
  const bootstrappedIdentity = useRef('');

  useEffect(() => {
    if (isCartApiConfigured) return;
    try { localStorage.setItem('house-of-bore-cart-v1', JSON.stringify({ version: 1, cart_id: cartId, status: 'active', items })); } catch { /* Storage can be unavailable in private browsing. */ }
  }, [cartId, items]);

  const applyCart = useCallback((cart) => {
    setItems(cart.items);
    setServerSubtotal(Number(cart.subtotal) || 0);
    setCartError('');
  }, []);

  const refreshCart = useCallback(async () => {
    if (!isCartApiConfigured || authLoading) return;
    setIsLoading(true);
    try {
      const cart = isCustomerCart ? await cartApi.merge() : await cartApi.guest();
      applyCart(cart);
      if (!didSyncLegacyCart.current && storedCart?.items?.length) {
        didSyncLegacyCart.current = true;
        let current = cart; const failed = [];
        for (const item of storedCart.items) {
          try { current = await cartApi.add(!isCustomerCart, item.variant_id, item.quantity); }
          catch { failed.push(item); }
        }
        applyCart(current);
        try {
          if (failed.length) localStorage.setItem('house-of-bore-cart-v1', JSON.stringify({ version: 1, cart_id: cartId, status: 'active', items: failed }));
          else localStorage.removeItem('house-of-bore-cart-v1');
        } catch { /* Existing cart data remains recoverable if storage cannot be changed. */ }
        if (failed.length) setCartError(`${failed.length} saved item${failed.length === 1 ? ' could' : 's could'} not be added because current availability or product status changed.`);
      }
    } catch (error) {
      if (isCustomerCart && error.code === 'CART_MERGE_CONFLICT') {
        try { const cart = await cartApi.customer(); applyCart(cart); setCartError(error.message); }
        catch (loadError) { setCartError(loadError.message); }
      } else setCartError(error.message);
    } finally { setIsLoading(false); }
  }, [authLoading, isCustomerCart, applyCart, storedCart, cartId]);

  useEffect(() => {
    const identity = isCustomerCart ? `customer:${customer.customer_id}` : 'guest';
    if (authLoading || bootstrappedIdentity.current === identity) return;
    bootstrappedIdentity.current = identity;
    refreshCart();
  }, [authLoading, customer?.customer_id, isCustomerCart, refreshCart]);

  const addItem = useCallback((item) => {
    if (isCartApiConfigured) {
      return cartApi.add(!isCustomerCart, item.variant_id, item.quantity).then((cart) => { applyCart(cart); return { ok: true, added: item.quantity, available: Math.max(0, (cart.items.find((entry) => entry.variant_id === item.variant_id)?.available_quantity ?? 0) - (cart.items.find((entry) => entry.variant_id === item.variant_id)?.quantity ?? 0)) }; });
    }
    const result = addCartItem(items, { ...item, cart_id: cartId, cart_item_id: items.find((entry) => entry.variant_id === item.variant_id)?.cart_item_id ?? createGuestCartId() });
    setItems(result.items);
    return result?.added ? { ok: true, added: result.added, available: result.available } : { ok: false, available: result?.available ?? 0 };
  }, [cartId, items, isCustomerCart, applyCart]);

  const setItemQuantity = useCallback((cartItemId, quantity) => {
    if (isCartApiConfigured) return cartApi.quantity(!isCustomerCart, cartItemId, Number(quantity)).then((cart) => { applyCart(cart); return { ok: true, available: cart.items.find((entry) => entry.cart_item_id === cartItemId)?.available_quantity ?? 0 }; });
    const item = items.find((entry) => entry.cart_item_id === cartItemId);
    if (!item) return { ok: false, available: 0 };
    const requested = Math.floor(Number(quantity));
    const stock = getAvailableQuantity(item.variant_id, item.available_quantity);
    if (!Number.isFinite(requested) || requested < 1) return { ok: false, available: stock };
    if (requested > stock && requested >= Number(item.quantity)) return { ok: false, available: stock, requested };
    setItems((current) => current.map((entry) => entry.cart_item_id === cartItemId ? { ...entry, quantity: requested } : entry));
    return { ok: true, available: stock };
  }, [items, isCustomerCart, applyCart]);

  const removeItem = useCallback((cartItemId) => {
    if (isCartApiConfigured) return cartApi.remove(!isCustomerCart, cartItemId).then(applyCart);
    setItems((current) => current.filter((item) => item.cart_item_id !== cartItemId));
  }, [isCustomerCart, applyCart]);
  const clearCart = useCallback(() => {
    if (isCartApiConfigured) return cartApi.clear(!isCustomerCart).then(applyCart);
    setItems([]);
  }, [isCustomerCart, applyCart]);
  const orderPlaced = useCallback(() => { setItems([]); setServerSubtotal(0); setCartError(''); }, []);
  const value = useMemo(() => ({ items, itemCount: getCartItemCount(items), subtotal: serverSubtotal ?? getCartSubtotal(items), isLoading, cartError, refreshCart, addItem, setItemQuantity, removeItem, clearCart, orderPlaced }), [items, serverSubtotal, isLoading, cartError, refreshCart, addItem, setItemQuantity, removeItem, clearCart, orderPlaced]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
