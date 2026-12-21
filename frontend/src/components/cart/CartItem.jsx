import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import CartQuantityControl from './CartQuantityControl.jsx';
import { getAvailableQuantity } from '../../services/cartService.js';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CartItem({ item, onQuantityChange, onRemove, compact = false }) {
  const max = Math.max(Number(item.quantity) || 0, getAvailableQuantity(item.variant_id, item.available_quantity));
  return <article className={`cart-item${compact ? ' cart-item--compact' : ''}`}>
    <Link className="cart-item__image" to={`/product/${item.slug}`} aria-label={`View ${item.name}`}><img src={item.image} alt={item.name} loading="lazy" /></Link>
    <div className="cart-item__details">
      <div className="cart-item__title-row"><Link className="cart-item__name" to={`/product/${item.slug}`}>{item.name}</Link>
        {compact && <button className="cart-remove" type="button" onClick={() => onRemove(item.cart_item_id)} aria-label={`Remove ${item.name} from bag`}><X size={17} /></button>}
      </div>
      <p className="cart-item__variant">{item.color || 'Colour not selected'} <span aria-hidden="true">·</span> {item.size || 'Size not selected'}</p>
      {!compact && <p className="cart-item__sku">SKU {item.sku}</p>}
      <p className="cart-item__unit">{currency.format(item.unit_price)} <span>each</span>{item.original_price > item.unit_price && <del>{currency.format(item.original_price)}</del>}</p>
      <div className="cart-item__controls">
        <CartQuantityControl quantity={item.quantity} max={max} label={item.name} onChange={(next) => onQuantityChange(item.cart_item_id, next)} />
        {!compact && <button className="cart-remove" type="button" onClick={() => onRemove(item.cart_item_id)} aria-label={`Remove ${item.name} from bag`}>Remove</button>}
      </div>
      {item.is_demo && item.quantity >= max && <p className="cart-item__stock-note">Maximum demonstration quantity reached.</p>}
      {!item.is_demo && item.available_quantity != null && Number(item.quantity) > Number(item.available_quantity) && <p className="cart-item__stock-note">Quantity exceeds the last availability returned. Current stock will be checked at checkout.</p>}
      {item.is_demo && <span className="cart-item__demo">Demonstration inventory</span>}
    </div>
    <p className="cart-item__subtotal" aria-label={`Subtotal ${currency.format(item.line_total != null ? Number(item.line_total) : Number(item.unit_price) * Number(item.quantity))}`}>{currency.format(item.line_total != null ? Number(item.line_total) : Number(item.unit_price) * Number(item.quantity))}</p>
  </article>;
}
