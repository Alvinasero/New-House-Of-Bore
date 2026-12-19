import React from 'react';

const options = [
  ['featured', 'Featured'],
  ['newest', 'Newest'],
  ['price-asc', 'Price: Low to High'],
  ['price-desc', 'Price: High to Low'],
  ['name-asc', 'Name: A to Z'],
  ['name-desc', 'Name: Z to A'],
];

export default function ProductSort({ value, onChange }) {
  return <label className="catalogue-sort"><span>Sort by</span><select value={value} onChange={(event) => onChange(event.target.value)} aria-label="Sort products">
    {options.map(([sort, label]) => <option key={sort} value={sort}>{label}</option>)}
  </select></label>;
}
