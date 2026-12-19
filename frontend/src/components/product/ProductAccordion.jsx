import React from 'react';
import { ChevronDown } from 'lucide-react';

export default function ProductAccordion({ items }) {
  return (
    <div className="product-accordions">
      {items.map(({ title, content }) => <details className="product-accordion" key={title}>
        <summary>{title}<ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="product-accordion__content">{content}</div>
      </details>)}
    </div>
  );
}
