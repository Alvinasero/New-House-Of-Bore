import React from 'react';
import { Ruler } from 'lucide-react';

export default function ProductSizeSelector({ sizes, selectedSize, onSelect, isSizeAvailable, onOpenSizeGuide, sizeGuideLabel }) {
  if (!sizes.length) return <p className="product-size-unavailable">Choose an available colour to view sizes.</p>;
  const isOneSize = sizes.length === 1 && sizes[0] === 'One size';
  return (
    <fieldset className="product-option-group">
      <legend>{sizes.some((size) => /^\d/.test(size)) ? 'Shoe size' : 'Size'}</legend>
      <div className="product-size-heading">
        <span>{selectedSize ? `Selected: ${selectedSize}` : isOneSize ? 'One size' : 'Choose a size'}</span>
        <button type="button" className="product-size-guide-link" onClick={onOpenSizeGuide}><Ruler size={14} />{sizeGuideLabel}</button>
      </div>
      <div className="product-size-options">
        {sizes.map((size) => {
          const available = isSizeAvailable(size);
          return <button key={size} type="button" className={`product-size-option ${selectedSize === size ? 'is-selected' : ''} ${!available ? 'is-unavailable' : ''}`} disabled={!available} onClick={() => onSelect(size)} aria-pressed={selectedSize === size} aria-label={`${size}${available ? '' : ', out of stock'}`}>{size}</button>;
        })}
      </div>
    </fieldset>
  );
}
