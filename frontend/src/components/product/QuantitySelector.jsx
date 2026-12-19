import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function QuantitySelector({ value, max, onChange, disabled = false }) {
  return (
    <div className="quantity-selector" role="group" aria-label="Quantity selector">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={disabled || value <= 1} aria-label="Decrease quantity"><Minus size={15} /></button>
      <output aria-live="polite" aria-label={`Quantity ${value}`}>{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label="Increase quantity"><Plus size={15} /></button>
    </div>
  );
}
