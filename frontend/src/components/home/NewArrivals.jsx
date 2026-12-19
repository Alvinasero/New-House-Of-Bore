import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../common/Container.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import ProductCard from './ProductCard.jsx';
import Spinner from '../common/Spinner.jsx';
import { getProducts, isCatalogApiConfigured } from '../../services/productCatalog.js';

export default function NewArrivals() {
  const [products, setProducts] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const controller = new AbortController(); getProducts({ signal: controller.signal }).then((items) => setProducts([...items].sort((a, b) => new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0)))).catch((e) => { if (e.name !== 'CanceledError' && e.code !== 'ERR_CANCELED') setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, []);
  return <section className="home-section arrivals-section" aria-labelledby="arrivals-heading"><Container size="wide">
    <SectionHeading titleId="arrivals-heading" eyebrow="RECENTLY SELECTED" title="New arrivals" description="Discover the latest additions to the HOUSE OF BORE collection." action={<Link className="home-text-link" to="/shop">View all <ArrowRight size={15} /></Link>} />
    {!isCatalogApiConfigured && import.meta.env.DEV && <p className="demo-catalogue-note">Development sample catalogue · prices and inventory are not live</p>}
    {loading ? <div className="catalogue-loading"><Spinner label="Loading latest products" /><span>Loading current arrivals</span></div> : error ? <p className="home-data-error" role="status">{error}</p> : products.length ? <div className="product-grid" aria-labelledby="arrivals-heading">{products.slice(0, 4).map((product) => <ProductCard key={product.product_id} product={product} />)}</div> : <p className="home-data-empty">New arrivals will appear here when products are published.</p>}
  </Container></section>;
}
