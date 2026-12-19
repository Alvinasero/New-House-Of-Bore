import React from 'react';
import { X } from 'lucide-react';

export default function ActiveFilters({ filters, onRemove, onClear }) {
  const chips = [
    ...filters.categories.map((value) => ({ key: `category:${value}`, label: value, remove: () => onRemove('categories', value) })),
    ...filters.sizes.map((value) => ({ key: `size:${value}`, label: `Size ${value}`, remove: () => onRemove('sizes', value) })),
    ...filters.colours.map((value) => ({ key: `colour:${value}`, label: value, remove: () => onRemove('colours', value) })),
    ...(filters.minPrice ? [{ key: 'min', label: `From KES ${Number(filters.minPrice).toLocaleString('en-KE')}`, remove: () => onRemove('minPrice') }] : []),
    ...(filters.maxPrice ? [{ key: 'max', label: `Up to KES ${Number(filters.maxPrice).toLocaleString('en-KE')}`, remove: () => onRemove('maxPrice') }] : []),
    ...(filters.availability !== 'all' ? [{ key: 'availability', label: filters.availability === 'in-stock' ? 'In stock' : 'Out of stock', remove: () => onRemove('availability') }] : []),
  ];
  if (!chips.length) return null;

  return (
    <div className="active-filters" aria-label="Active filters">
      {chips.map((chip) => <button type="button" key={chip.key} className="active-filter-chip" onClick={chip.remove}>{chip.label}<X size={13} aria-hidden="true" /></button>)}
      <button type="button" className="active-filters__clear" onClick={onClear}>Clear all</button>
    </div>
  );
}
