import React from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function SummaryContents({ items, subtotal, deliveryOption, taxAmount }) {
  const hasDemoItems = items.some((item) => item.is_demo);
  const rawDeliveryFee = deliveryOption?.delivery_fee ?? deliveryOption?.fee;
  const hasDeliveryFee = deliveryOption && rawDeliveryFee !== undefined && rawDeliveryFee !== null && Number.isFinite(Number(rawDeliveryFee));
  const deliveryFee = hasDeliveryFee ? Number(rawDeliveryFee) : 0;
  const total = subtotal + deliveryFee + taxAmount;
  return <>
    <ul className="checkout-summary__items">{items.map((item) => <li key={item.cart_item_id} className="checkout-summary-item">
      <div className="checkout-summary-item__image"><img src={item.image} alt="" loading="lazy" /><span>{item.quantity}</span></div>
      <div className="checkout-summary-item__details"><strong>{item.name}</strong><span>{[item.color, item.size].filter(Boolean).join(' · ')}</span><small>{currency.format(Number(item.unit_price))} each</small></div>
      <span className="checkout-summary-item__line">{currency.format(item.line_total != null ? Number(item.line_total) : Number(item.unit_price) * Number(item.quantity))}</span>
    </li>)}</ul>
    <div className="checkout-summary__line"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>
    <div className="checkout-summary__line"><span>Delivery</span><strong>{hasDeliveryFee ? currency.format(deliveryFee) : <em>{deliveryOption ? 'Fee pending' : 'Calculated by destination'}</em>}</strong></div>
    {taxAmount > 0 && <div className="checkout-summary__line"><span>Tax</span><strong>{currency.format(taxAmount)}</strong></div>}
    <div className="checkout-summary__total"><span>{hasDeliveryFee ? 'Estimated total' : 'Subtotal before delivery'}</span><strong>{currency.format(total)}</strong></div>
    <p className="checkout-summary__disclaimer">{hasDemoItems ? 'Sample prices and availability are estimates and cannot be submitted as real orders.' : 'The server recalculates prices, delivery fees, and stock before creating your order.'}</p>
    <p className="checkout-summary__secure"><ShieldCheck size={15} aria-hidden="true" /> Payment is not collected during checkout.</p>
  </>;
}

export default function OrderSummary({ deliveryOption, taxAmount = 0 }) {
  const { items, subtotal } = useCart();
  const rawDeliveryFee = deliveryOption?.delivery_fee ?? deliveryOption?.fee;
  const hasDeliveryFee = deliveryOption && rawDeliveryFee !== undefined && rawDeliveryFee !== null && Number.isFinite(Number(rawDeliveryFee));
  const mobileTotal = subtotal + (hasDeliveryFee ? Number(rawDeliveryFee) : 0) + taxAmount;
  return <aside className="checkout-order-summary" aria-label="Order summary">
    <details className="checkout-order-summary__mobile">
      <summary><span>{hasDeliveryFee ? 'Estimated order total' : 'Subtotal before delivery'} · {items.length} {items.length === 1 ? 'item' : 'items'}</span><strong>{currency.format(mobileTotal)}</strong><ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="checkout-order-summary__body"><SummaryContents items={items} subtotal={subtotal} deliveryOption={deliveryOption} taxAmount={taxAmount} /></div>
    </details>
    <div className="checkout-order-summary__desktop"><h2>Order summary</h2><SummaryContents items={items} subtotal={subtotal} deliveryOption={deliveryOption} taxAmount={taxAmount} /></div>
  </aside>;
}
