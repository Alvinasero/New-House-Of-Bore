import React from 'react';

export default function Pagination({ shown, total, onLoadMore }) {
  if (shown >= total) return null;
  return <div className="catalogue-pagination"><p>Showing {shown} of {total} pieces</p><button type="button" className="button button--outline" onClick={onLoadMore}>Load more</button></div>;
}
