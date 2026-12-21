import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import CartItem from './CartItem.jsx';
import CartSummary from './CartSummary.jsx';
import EmptyCart from './EmptyCart.jsx';
import { useCart } from '../../context/CartContext.jsx';
import useBodyScrollLock from '../../hooks/useBodyScrollLock.js';

export default function MiniCartDrawer({ open, onClose }) {
  const { items, itemCount, subtotal, setItemQuantity, removeItem, cartError, isLoading } = useCart();
  const drawerRef = useRef(null);
  const closeRef = useRef(null);
  const [message, setMessage] = useState('');
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const focusable = [...(drawerRef.current?.querySelectorAll('a[href], button:not(:disabled)') ?? [])];
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previousFocus?.focus?.(); };
  }, [open, onClose]);

  const changeQuantity = async (id, quantity) => {
    try { const result = await setItemQuantity(id, quantity); setMessage(result.ok ? '' : `Only ${result.available} piece${result.available === 1 ? '' : 's'} are available.`); }
    catch (error) { setMessage(error.message || 'We could not update that quantity.'); }
  };

  if (!open) return null;
  return <div className="mini-cart-layer">
    <button className="mini-cart-overlay" type="button" aria-label="Close shopping bag" onClick={onClose} />
    <aside ref={drawerRef} className="mini-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="mini-cart-title">
      <header className="mini-cart-drawer__header"><div><p className="eyebrow">HOUSE OF BORE</p><h2 id="mini-cart-title">Your bag <span>({itemCount})</span></h2></div><button ref={closeRef} className="icon-button" type="button" onClick={onClose} aria-label="Close shopping bag"><X size={20} /></button></header>
      {(message || cartError) && <p className="cart-feedback cart-feedback--drawer" role={cartError ? 'alert' : 'status'}>{message || cartError}</p>}
      {!items.length && isLoading ? <p className="mini-cart-empty" role="status">Loading your bag…</p> : !items.length ? <div className="mini-cart-empty"><EmptyCart /></div> : <>
        <div className="mini-cart-drawer__items">{items.map((item) => <CartItem key={item.cart_item_id} item={item} compact onQuantityChange={changeQuantity} onRemove={async (id) => { try { await removeItem(id); setMessage('Item removed from your bag.'); } catch (error) { setMessage(error.message || 'We could not remove that item.'); } }} />)}</div>
        <CartSummary subtotal={subtotal} items={items} drawer onCheckout={onClose} />
        <Link className="mini-cart-view" to="/cart" onClick={onClose}>View your bag <ArrowRight size={14} aria-hidden="true" /></Link>
      </>}
      <span className="sr-only"><ShoppingBag aria-hidden="true" /> Shopping bag drawer</span>
    </aside>
  </div>;
}
