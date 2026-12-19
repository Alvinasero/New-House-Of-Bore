import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import useBodyScrollLock from '../../hooks/useBodyScrollLock.js';
import { getProductCategoryName, getProducts, searchProducts } from '../../services/productCatalog.js';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });
const suggestions = ['Linen shirt', 'Knitwear', 'Accessories', 'Shoes'];
const recentKey = 'hob_recent_searches';

export default function SearchOverlay({ open, onClose }) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const loadedRef = useRef(false);
  useBodyScrollLock(open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (open) {
      try { setRecent(JSON.parse(sessionStorage.getItem(recentKey) || '[]')); } catch { setRecent([]); }
      requestAnimationFrame(() => inputRef.current?.focus());
      if (!loadedRef.current) {
        setLoading(true);
        getProducts().then((items) => { setProducts(items); loadedRef.current = true; }).catch(() => setProducts([])).finally(() => setLoading(false));
      }
    }
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  const results = useMemo(() => debouncedQuery ? searchProducts(products, debouncedQuery, 6) : [], [products, debouncedQuery]);
  useEffect(() => setSelected(0), [debouncedQuery]);

  const goToSearch = (searchTerm = query) => {
    const term = searchTerm.trim();
    if (!term) return;
    const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, 5);
    setRecent(next);
    try { sessionStorage.setItem(recentKey, JSON.stringify(next)); } catch { /* Search remains usable without storage. */ }
    onClose();
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setSelected((current) => (current + 1) % results.length); }
    if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setSelected((current) => (current - 1 + results.length) % results.length); }
    if (event.key === 'Enter' && !event.nativeEvent.isComposing && results[selected]) { event.preventDefault(); onClose(); navigate(`/product/${results[selected].slug}`); }
  };

  return <dialog ref={dialogRef} className="search-dialog" aria-label="Search House of Bore" onClose={onClose} onCancel={onClose} onClick={(event) => {
    if (event.target === dialogRef.current) onClose();
  }}>
    <div className="search-dialog__panel">
      <div className="search-dialog__topline"><span className="eyebrow">Find your next favourite</span><button className="icon-link" type="button" onClick={onClose} aria-label="Close search"><X size={20} /></button></div>
      <form className="search-form" role="search" onSubmit={(event) => { event.preventDefault(); goToSearch(); }}>
        <Search size={22} aria-hidden="true" />
        <label className="sr-only" htmlFor="store-search">Search by product, category, description, SKU, colour or size</label>
        <input id="store-search" ref={inputRef} type="search" value={query} onKeyDown={onKeyDown} onChange={(event) => setQuery(event.target.value)} placeholder="What are you looking for?" autoComplete="off" aria-controls="search-suggestions" />
        {query && <button className="search-form__clear" type="button" onClick={() => { setQuery(''); setDebouncedQuery(''); inputRef.current?.focus(); }} aria-label="Clear search">Clear</button>}
        <button className="search-form__submit" type="submit"><span>View all</span><ArrowRight size={17} /></button>
      </form>
      <div className="search-dialog__results" id="search-suggestions">
        {debouncedQuery ? <>
          <p className="search-dialog__section-title" aria-live="polite">{loading ? 'Searching…' : `${results.length}${results.length === 6 ? '+' : ''} matching pieces`}</p>
          {loading ? <p className="search-dialog__empty">Searching the collection…</p> : results.length ? <ul className="search-result-list" aria-label="Product suggestions">{results.map((product, index) => <li key={product.product_id}>
            <button type="button" className={`search-result${selected === index ? ' is-selected' : ''}`} onMouseEnter={() => setSelected(index)} onClick={() => { onClose(); navigate(`/product/${product.slug}`); }}>
              <img src={product.image} alt="" loading="lazy" /><span className="search-result__info"><strong>{product.name}</strong><small>{getProductCategoryName(product)}</small></span><span className="search-result__price">{currency.format(product.base_price)}</span>
            </button>
          </li>)}</ul> : <p className="search-dialog__empty">No pieces found. Try another name, colour or size.</p>}
          {results.length > 0 && <button type="button" className="search-view-all" onClick={() => goToSearch()}>View all results for “{debouncedQuery}” <ArrowRight size={15} /></button>}
        </> : <div className="search-discovery">
          {recent.length > 0 && <div><p className="search-dialog__section-title">Recent searches</p><div className="search-suggestions">{recent.map((term) => <button type="button" key={term} onClick={() => { setQuery(term); goToSearch(term); }}>{term}</button>)}</div></div>}
          <div><p className="search-dialog__section-title">Suggested searches</p><div className="search-suggestions">{suggestions.map((term) => <button type="button" key={term} onClick={() => { setQuery(term); goToSearch(term); }}>{term}</button>)}</div></div>
        </div>}
      </div>
    </div>
  </dialog>;
}
