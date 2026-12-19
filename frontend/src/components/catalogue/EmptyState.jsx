import React from 'react';
import { Search } from 'lucide-react';

export default function EmptyState({ hasProducts, onClear }) {
  return (
    <div className="catalogue-empty" role="status">
      <span className="catalogue-empty__icon"><Search size={20} aria-hidden="true" /></span>
      <h2>{hasProducts ? 'No pieces found' : 'The collection is being prepared'}</h2>
      <p>{hasProducts ? 'Try a different search or remove one or more filters to see more of the edit.' : 'There are no products available right now. Please check back soon.'}</p>
      {hasProducts && <button type="button" className="button button--outline" onClick={onClear}>Clear search and filters</button>}
    </div>
  );
}
