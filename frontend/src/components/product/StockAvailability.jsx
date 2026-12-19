import React from 'react';
import { StatusIndicator } from '../common/Badge.jsx';

export default function StockAvailability({ quantity, comingSoon = false, alreadyInBag = false, isDemo = true }) {
  if (comingSoon) return <div className="product-stock product-stock--demo"><StatusIndicator tone="muted">{isDemo ? 'Coming soon' : 'Availability unavailable'}</StatusIndicator><span>{isDemo ? 'Demonstration availability' : 'Stock details will be checked at checkout.'}</span></div>;
  if (alreadyInBag && !quantity) return <div className="product-stock product-stock--demo"><StatusIndicator tone="muted">In your bag</StatusIndicator><span>{isDemo ? 'Sample quantity limit reached' : 'Available quantity is already in your bag'}</span></div>;
  if (quantity === null || quantity === undefined) return <div className="product-stock product-stock--demo"><StatusIndicator tone="muted">Select a size</StatusIndicator><span>{isDemo ? 'Sample availability varies by variant' : 'Availability varies by selected variant'}</span></div>;
  if (!quantity) return <div className="product-stock product-stock--demo"><StatusIndicator tone="muted">Out of stock</StatusIndicator><span>{isDemo ? 'Sample stock only' : 'This variant is currently unavailable'}</span></div>;
  if (quantity <= 3) return <div className="product-stock product-stock--demo"><StatusIndicator tone="warning">Low stock</StatusIndicator><span>{isDemo ? `Sample stock: ${quantity} available` : `Last reported: ${quantity} available`}</span></div>;
  return <div className="product-stock product-stock--demo"><StatusIndicator>In stock</StatusIndicator><span>{isDemo ? `Sample stock: ${quantity} available` : 'Availability will be validated at checkout'}</span></div>;
}
