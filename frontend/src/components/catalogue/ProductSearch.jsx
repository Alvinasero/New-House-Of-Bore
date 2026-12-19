import React from 'react';
import { Search, X } from 'lucide-react';

export default function ProductSearch({ value, onChange }) {
  return (
    <label className="catalogue-search">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">Search products</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Search the collection" />
      {value && <button type="button" onClick={() => onChange('')} aria-label="Clear search"><X size={16} /></button>}
    </label>
  );
}
