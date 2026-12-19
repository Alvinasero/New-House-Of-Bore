import React, { useEffect, useMemo, useState } from 'react';
import { ListFilter } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Container from '../components/common/Container.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ProductCard from '../components/home/ProductCard.jsx';
import ActiveFilters from '../components/catalogue/ActiveFilters.jsx';
import EmptyState from '../components/catalogue/EmptyState.jsx';
import FilterDrawer from '../components/catalogue/FilterDrawer.jsx';
import Pagination from '../components/catalogue/Pagination.jsx';
import ProductFilters from '../components/catalogue/ProductFilters.jsx';
import ProductSearch from '../components/catalogue/ProductSearch.jsx';
import ProductSort from '../components/catalogue/ProductSort.jsx';
import { filterAndSortProducts, getProductCategoryName, getProductFacets, getProducts, isCatalogApiConfigured } from '../services/productCatalog.js';

const PAGE_SIZE = 8;
const emptyFilters = () => ({ categories: [], sizes: [], colours: [], minPrice: '', maxPrice: '', availability: 'all', search: '' });
const categoryName = (value) => value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : '';
const queryPrice = (value) => value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? String(Number(value)) : '';
const parseParams = (params, routeCategory) => ({
  ...emptyFilters(),
  categories: routeCategory ? [categoryName(routeCategory)] : params.getAll('category'),
  sizes: params.getAll('size'),
  colours: params.getAll('colour'),
  minPrice: queryPrice(params.get('min')),
  maxPrice: queryPrice(params.get('max')),
  availability: ['all', 'in-stock', 'out-of-stock'].includes(params.get('availability')) ? params.get('availability') : 'all',
  search: params.get('q') || '',
});
const selectedCount = (filters) => filters.categories.length + filters.sizes.length + filters.colours.length + Number(Boolean(filters.minPrice || filters.maxPrice)) + Number(filters.availability !== 'all');
const sameFilters = (a, b) => ['categories', 'sizes', 'colours'].every((field) => {
  const left = a?.[field] ?? [];
  const right = b?.[field] ?? [];
  return left.length === right.length && left.every((value, index) => value === right[index]);
}) && ['minPrice', 'maxPrice', 'availability', 'search'].every((field) => a?.[field] === b?.[field]);
const buildParams = (filters, sortBy, omitRouteCategory = false) => {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set('q', filters.search.trim());
  if (!omitRouteCategory) filters.categories.forEach((value) => params.append('category', value));
  filters.sizes.forEach((value) => params.append('size', value));
  filters.colours.forEach((value) => params.append('colour', value));
  if (filters.minPrice !== '') params.set('min', filters.minPrice);
  if (filters.maxPrice !== '') params.set('max', filters.maxPrice);
  if (filters.availability !== 'all') params.set('availability', filters.availability);
  if (sortBy !== 'featured') params.set('sort', sortBy);
  return params;
};

export default function ShopPage({ categoryPreset = '' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeCategory = categoryPreset || '';
  const isSearchPage = location.pathname === '/search';
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');
  const [reloadCatalogue, setReloadCatalogue] = useState(0);
  const [filters, setFilters] = useState(() => parseParams(new URLSearchParams(location.search), routeCategory));
  const [draftFilters, setDraftFilters] = useState(null);
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'featured');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoading(true); setCatalogueError('');
    getProducts({ signal: controller.signal }).then((items) => { if (active) setProducts(items); })
      .catch((error) => { if (active && error.code !== 'ERR_CANCELED') { setProducts([]); setCatalogueError(error.message || 'The catalogue could not be loaded.'); } })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [reloadCatalogue]);

  // URL is the shareable state boundary; browser back/forward restores filters and sorting.
  useEffect(() => {
    const nextFilters = parseParams(new URLSearchParams(location.search), routeCategory);
    setFilters((current) => sameFilters(current, nextFilters) ? current : nextFilters);
    const requestedSort = new URLSearchParams(location.search).get('sort');
    const nextSort = ['featured', 'newest', 'price-asc', 'price-desc', 'name-asc', 'name-desc'].includes(requestedSort) ? requestedSort : 'featured';
    setSortBy((current) => current === nextSort ? current : nextSort);
    // State is compared before updating, so locally-written query changes do not loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search, routeCategory]);

  useEffect(() => {
    const params = buildParams(filters, sortBy, Boolean(routeCategory));
    const next = params.toString();
    if (next !== location.search.replace(/^\?/, '')) setSearchParams(params, { replace: filters.search !== parseParams(new URLSearchParams(location.search), routeCategory).search });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, sortBy, routeCategory]);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filters, sortBy]);

  const categoryProducts = useMemo(() => filters.categories.length
    ? products.filter((product) => filters.categories.some((category) => category.toLowerCase() === getProductCategoryName(product).toLowerCase()))
    : products, [products, filters.categories]);
  const facets = useMemo(() => ({ ...getProductFacets(categoryProducts), categories: getProductFacets(products).categories }), [categoryProducts, products]);
  const filteredProducts = useMemo(() => filterAndSortProducts(products, filters, sortBy), [products, filters, sortBy]);
  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const setFilter = (field, value) => {
    const next = { ...filters, [field]: value };
    setFilters(next);
    if (field === 'categories' && routeCategory) {
      const params = buildParams(next, sortBy);
      navigate(`/shop${params.size ? `?${params}` : ''}`, { replace: true });
    }
  };
  const openFilterDrawer = () => { if (!draftFilters) setDraftFilters({ ...filters, categories: [...filters.categories], sizes: [...filters.sizes], colours: [...filters.colours] }); setFilterDrawerOpen(true); };
  const clearFilters = () => {
    const next = { ...emptyFilters(), search: filters.search };
    setFilters(next);
    setSortBy('featured');
    setDraftFilters(null);
    setVisibleCount(PAGE_SIZE);
    setFilterDrawerOpen(false);
    if (routeCategory || (isSearchPage && !filters.search)) navigate(filters.search ? `/search?q=${encodeURIComponent(filters.search)}` : '/shop');
  };
  const removeFilter = (field, value) => {
    if (['categories', 'sizes', 'colours'].includes(field)) {
      const updated = filters[field].filter((item) => item !== value);
      setFilter(field, updated);
    } else if (field === 'availability') setFilter(field, 'all');
    else setFilter(field, '');
  };

  const searchTitle = filters.search ? `Results for “${filters.search}”` : 'Search';
  const heading = isSearchPage ? searchTitle : routeCategory ? `Shop ${categoryName(routeCategory)}` : 'Shop All';
  const intro = isSearchPage ? 'Explore pieces matching your search across the collection.' : 'Considered clothing, footwear and everyday pieces, selected to move with you.';

  return <div className={`shop-page${isSearchPage ? ' shop-page--search' : ''}`}>
    <section className="shop-intro"><Container size="wide">
      <nav className="shop-breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span>{isSearchPage ? <><Link to="/shop">Shop All</Link><span aria-hidden="true">/</span><span aria-current="page">Search</span></> : <span aria-current="page">{heading}</span>}</nav>
      <div className="shop-intro__copy"><p className="eyebrow">{isSearchPage ? 'DISCOVER THE COLLECTION' : 'THE HOUSE OF BORE EDIT'}</p><h1 className="type-page">{heading}</h1><p>{intro}</p></div>
    </Container></section>

    <Container size="wide" className="catalogue-container">
      {!isCatalogApiConfigured && import.meta.env.DEV && <p className="catalogue-demo-notice">Development sample catalogue · prices and stock are not live</p>}
      <div className="catalogue-toolbar"><ProductSearch value={filters.search} onChange={(value) => setFilter('search', value)} />
        <div className="catalogue-toolbar__controls"><button type="button" className="catalogue-filter-trigger" onClick={openFilterDrawer} aria-haspopup="dialog" aria-expanded={filterDrawerOpen}><ListFilter size={16} aria-hidden="true" />Filters{selectedCount(filters) > 0 && <span className="catalogue-filter-trigger__count">{selectedCount(filters)}</span>}</button><ProductSort value={sortBy} onChange={setSortBy} /></div>
      </div>
      <div className="catalogue-layout">
        <aside className="catalogue-sidebar" aria-label="Filter products"><ProductFilters filters={filters} setFilter={setFilter} facets={facets} onClear={clearFilters} /></aside>
        <section className="catalogue-results" aria-label="Products">
          <div className="catalogue-results__heading"><p aria-live="polite">{isLoading ? 'Loading pieces…' : `${filteredProducts.length} ${filteredProducts.length === 1 ? 'piece' : 'pieces'}${isSearchPage ? ' found' : ''}`}</p></div>
          <ActiveFilters filters={filters} onRemove={removeFilter} onClear={clearFilters} />
          {isLoading ? <div className="catalogue-loading"><Spinner label="Loading products" /><span>Gathering the collection</span></div>
            : catalogueError ? <div className="catalogue-empty" role="alert"><h2>Catalogue unavailable</h2><p>{catalogueError}</p><button className="button button--outline" type="button" onClick={() => setReloadCatalogue((value) => value + 1)}>Try again</button></div>
              : visibleProducts.length ? <><div className="catalogue-product-grid">{visibleProducts.map((product) => <ProductCard key={product.product_id} product={product} variant="catalogue" />)}</div><Pagination shown={visibleProducts.length} total={filteredProducts.length} onLoadMore={() => setVisibleCount((count) => count + PAGE_SIZE)} /></>
              : isSearchPage && !products.length ? <EmptyState hasProducts={false} onClear={clearFilters} />
                : isSearchPage && filters.search && !filteredProducts.length ? <div className="catalogue-empty" role="status"><span className="catalogue-empty__icon"><ListFilter size={20} aria-hidden="true" /></span><h2>NO PIECES FOUND</h2><p>We couldn't find a match. Try another search or explore our collections.</p><div className="catalogue-empty__actions"><button type="button" className="button button--outline" onClick={clearFilters}>Clear filters</button><Link className="button button--primary" to="/shop">Shop all products</Link></div></div>
                  : <EmptyState hasProducts={products.length > 0} onClear={clearFilters} />}
        </section>
      </div>
    </Container>
    <FilterDrawer open={filterDrawerOpen} onClose={() => setFilterDrawerOpen(false)} filters={draftFilters || filters} setFilter={(field, value) => setDraftFilters((current) => ({ ...(current || filters), [field]: value }))} facets={facets} selectedCount={selectedCount(draftFilters || filters)} resultCount={filterAndSortProducts(products, draftFilters || filters, sortBy).length} onClearDraft={() => setDraftFilters({ ...emptyFilters(), search: (draftFilters || filters).search })} onApply={() => { const next = draftFilters || filters; setFilters(next); if (routeCategory) { const params = buildParams(next, sortBy); navigate(`/shop${params.size ? `?${params}` : ''}`, { replace: true }); } setDraftFilters(null); setFilterDrawerOpen(false); }} />
  </div>;
}
