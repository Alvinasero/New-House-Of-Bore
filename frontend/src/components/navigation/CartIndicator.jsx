import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';

export default function CartIndicator({ onNavigate, onOpen, className = '', label }) {
  const { itemCount = 0 } = useCart();
  const count = Math.max(0, Number(itemCount) || 0);

  const content = <>
      <ShoppingBag size={19} strokeWidth={1.55} aria-hidden="true" />
      {label && <span className="cart-indicator__label">{label}</span>}
      <span className="cart-indicator__count" aria-hidden="true">{count > 99 ? '99+' : count}</span>
    </>;
  const classNames = `icon-link cart-indicator ${className}`.trim();
  return onOpen
    ? <button className={classNames} type="button" onClick={onOpen} aria-label={`Open shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`} aria-haspopup="dialog">{content}</button>
    : <Link className={classNames} to="/cart" onClick={onNavigate} aria-label={`Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`}>{content}</Link>;
}
