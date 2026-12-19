import React from 'react';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });

export default function ProductPrice({ price, originalPrice }) {
  return <div className="product-detail-price"><span>{currency.format(Number(price) || 0)}</span>{originalPrice && originalPrice > price && <del>{currency.format(originalPrice)}</del>}</div>;
}
