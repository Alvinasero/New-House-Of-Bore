import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function CartQuantityControl({ quantity, onChange, max, label }) {
  return <div className="cart-quantity" aria-label={`Quantity for ${label}`}>
    <button type="button" aria-label={`Decrease ${label} quantity`} disabled={quantity <= 1} onClick={() => onChange(quantity - 1)}><Minus size={14} aria-hidden="true" /></button>
    <output aria-live="polite">{quantity}</output>
    <button type="button" aria-label={`Increase ${label} quantity`} disabled={quantity >= max} onClick={() => onChange(quantity + 1)}><Plus size={14} aria-hidden="true" /></button>
  </div>;
}
