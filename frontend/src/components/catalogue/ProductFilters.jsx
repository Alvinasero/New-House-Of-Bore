import React from 'react';

const formatKes = (value) => `KES ${Number(value || 0).toLocaleString('en-KE')}`;
const swatchColors = { black: '#24231f', white: '#fffefa', beige: '#d6c5a9', brown: '#76533f', olive: '#686d53' };

function CheckOption({ id, label, checked, onChange, swatch }) {
  return <label className={`filter-option${swatch ? ' filter-option--swatch' : ''}`} htmlFor={id}>
    <input id={id} type="checkbox" checked={checked} onChange={onChange} />
    {swatch && <span className="filter-swatch" style={{ '--swatch': swatchColors[label.toLowerCase()] || '#aaa' }} aria-hidden="true" />}
    <span>{label}</span>
  </label>;
}

function CheckGroup({ title, values, selected, onToggle, prefix, swatches = false }) {
  if (!values.length) return null;
  return <details className="filter-accordion" open>
    <summary>{title}<span aria-hidden="true">{selected.length ? ` · ${selected.length}` : ''}</span></summary>
    <fieldset className="filter-group"><legend className="sr-only">{title}</legend>
      {values.map((value) => {
        const id = `${prefix}-${title.toLowerCase()}-${value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        return <CheckOption key={value} id={id} label={value} checked={selected.includes(value)} swatch={swatches} onChange={() => onToggle(value)} />;
      })}
    </fieldset>
  </details>;
}

export default function ProductFilters({ filters, setFilter, facets, onClear, idPrefix = 'sidebar', selectedCount = 0, hideClear = false }) {
  const toggle = (field, value) => {
    const current = filters[field];
    setFilter(field, current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };
  const lower = filters.minPrice === '' ? facets.minPrice : Math.max(facets.minPrice, Number(filters.minPrice));
  const upper = filters.maxPrice === '' ? facets.maxPrice : Math.min(facets.maxPrice, Number(filters.maxPrice));
  const setRange = (key, value) => setFilter(key, String(value));

  return <div className={`product-filters product-filters--${idPrefix}`}>
    <div className="product-filters__heading"><h2>Filters{ idPrefix === 'drawer' && selectedCount ? ` (${selectedCount})` : ''}</h2>{!hideClear && <button type="button" onClick={onClear}>Clear all</button>}</div>
    <CheckGroup title="Category" values={facets.categories} selected={filters.categories} onToggle={(value) => toggle('categories', value)} prefix={idPrefix} />
    <details className="filter-accordion" open>
      <summary>Price <span>(KES)</span></summary>
      <fieldset className="filter-group"><legend className="sr-only">Price range, Kenyan Shillings</legend>
        <div className="price-fields">
          <label htmlFor={`${idPrefix}-price-min`}>Min<input id={`${idPrefix}-price-min`} type="number" min={facets.minPrice} max={facets.maxPrice} inputMode="numeric" placeholder={String(facets.minPrice)} value={filters.minPrice} onChange={(event) => setFilter('minPrice', event.target.value)} /></label>
          <span aria-hidden="true">–</span>
          <label htmlFor={`${idPrefix}-price-max`}>Max<input id={`${idPrefix}-price-max`} type="number" min={facets.minPrice} max={facets.maxPrice} inputMode="numeric" placeholder={String(facets.maxPrice)} value={filters.maxPrice} onChange={(event) => setFilter('maxPrice', event.target.value)} /></label>
        </div>
        {facets.maxPrice > facets.minPrice && <div className="price-ranges" aria-label="Adjust price range">
          <label><span className="sr-only">Minimum price, {formatKes(facets.minPrice)} to {formatKes(facets.maxPrice)}</span><input type="range" min={facets.minPrice} max={facets.maxPrice} step="100" value={Math.min(lower, upper)} onChange={(event) => setRange('minPrice', Math.min(Number(event.target.value), upper))} /></label>
          <label><span className="sr-only">Maximum price, {formatKes(facets.minPrice)} to {formatKes(facets.maxPrice)}</span><input type="range" min={facets.minPrice} max={facets.maxPrice} step="100" value={Math.max(upper, lower)} onChange={(event) => setRange('maxPrice', Math.max(Number(event.target.value), lower))} /></label>
          <p>{formatKes(lower)} – {formatKes(upper)}</p>
        </div>}
      </fieldset>
    </details>
    <CheckGroup title="Size" values={facets.sizes} selected={filters.sizes} onToggle={(value) => toggle('sizes', value)} prefix={idPrefix} />
    <CheckGroup title="Colour" values={facets.colours} selected={filters.colours} onToggle={(value) => toggle('colours', value)} prefix={idPrefix} swatches />
    <details className="filter-accordion" open>
      <summary>Availability</summary>
      <fieldset className="filter-group"><legend className="sr-only">Availability</legend>
        {[['all', 'All items'], ['in-stock', 'In stock'], ['out-of-stock', 'Out of stock']].map(([value, label]) => <label className="filter-option" key={value} htmlFor={`${idPrefix}-availability-${value}`}>
          <input id={`${idPrefix}-availability-${value}`} type="radio" name={`${idPrefix}-availability`} checked={filters.availability === value} onChange={() => setFilter('availability', value)} /><span>{label}</span>
        </label>)}
      </fieldset>
    </details>
  </div>;
}
