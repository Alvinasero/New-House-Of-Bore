import React from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import PromoCodeForm from './PromoCodeForm.jsx';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });

function SummaryContents({ items, subtotal, promotion, deliveryOption, taxAmount }) {
  const hasDemoItems = items.some((item) => item.is_demo);
  const discount = promotion?.status === 'applied' ? Math.max(0, Number(promotion.discountAmount) || 0) : 0;
  const rawDeliveryFee = deliveryOption?.delivery_fee ?? deliveryOption?.fee;
  const hasDeliveryFee = deliveryOption && rawDeliveryFee !== undefined && rawDeliveryFee !== null && Number.isFinite(Number(rawDeliveryFee));
  const deliveryFee = hasDeliveryFee ? Number(rawDeliveryFee) : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee + taxAmount);
  const itemSavings = items.reduce((sum, item) => sum + Math.max(0, Number(item.original_price || 0) - Number(item.unit_price || 0)) * Number(item.quantity || 0), 0);
  return <>
    <ul className="checkout-summary__items">{items.map((item) => <li key={item.cart_item_id} className="checkout-summary-item">
      <div className="checkout-summary-item__image"><img src={item.image} alt="" loading="lazy" /><span>{item.quantity}</span></div>
      <div className="checkout-summary-item__details"><strong>{item.name}</strong><span>{[item.color, item.size].filter(Boolean).join(' · ')}</span><small>{currency.format(item.unit_price)} each</small></div>
      <span className="checkout-summary-item__line">{currency.format(Number(item.unit_price) * Number(item.quantity))}</span>
    </li>)}</ul>
    <div className="checkout-summary__line"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>
    {itemSavings > 0 && <p className="checkout-summary__note">{hasDemoItems ? 'Sample reductions' : 'Product savings'}: {currency.format(itemSavings)}.</p>}
    {discount > 0 && <div className="checkout-summary__line is-discount"><span>Promotion · {promotion.code}</span><strong>−{currency.format(discount)}</strong></div>}
    <div className="checkout-summary__line"><span>Delivery</span><strong>{hasDeliveryFee ? currency.format(deliveryFee) : <em>{deliveryOption ? 'Fee pending' : 'Calculated by destination'}</em>}</strong></div>
    {taxAmount > 0 && <div className="checkout-summary__line"><span>Tax</span><strong>{currency.format(taxAmount)}</strong></div>}
    <div className="checkout-summary__total"><span>{hasDeliveryFee ? 'Estimated total' : 'Subtotal before delivery'}</span><strong>{currency.format(total)}</strong></div>
    <p className="checkout-summary__disclaimer">{hasDemoItems ? 'Sample prices and availability are estimates and cannot be submitted as real orders.' : 'Prices, discounts, delivery and inventory are estimates until the server confirms them before accepting the order.'}</p>
    <p className="checkout-summary__secure"><ShieldCheck size={15} aria-hidden="true" /> Payment details are handled by a secure provider.</p>
  </>;
}

export default function OrderSummary({ promotion, deliveryOption, taxAmount = 0 }) {
  const { items, subtotal } = useCart();
  const discount = promotion?.status === 'applied' ? Math.max(0, Number(promotion.discountAmount) || 0) : 0;
  const rawDeliveryFee = deliveryOption?.delivery_fee ?? deliveryOption?.fee;
  const hasDeliveryFee = deliveryOption && rawDeliveryFee !== undefined && rawDeliveryFee !== null && Number.isFinite(Number(rawDeliveryFee));
  const mobileTotal = Math.max(0, subtotal - discount + (hasDeliveryFee ? Number(rawDeliveryFee) : 0) + taxAmount);
  return <aside className="checkout-order-summary" aria-label="Order summary">
    <details className="checkout-order-summary__mobile">
      <summary><span>{hasDeliveryFee ? 'Estimated order total' : 'Subtotal before delivery'} · {items.length} {items.length === 1 ? 'item' : 'items'}</span><strong>{currency.format(mobileTotal)}</strong><ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="checkout-order-summary__body"><SummaryContents items={items} subtotal={subtotal} promotion={promotion} deliveryOption={deliveryOption} taxAmount={taxAmount} /></div>
    </details>
    <div className="checkout-order-summary__desktop"><h2>Order summary</h2><SummaryContents items={items} subtotal={subtotal} promotion={promotion} deliveryOption={deliveryOption} taxAmount={taxAmount} /></div>
    <PromoCodeForm />
  </aside>;
}
