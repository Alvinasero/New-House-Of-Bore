import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../common/Container.jsx';
import Spinner from '../common/Spinner.jsx';
import CategoryCard from './CategoryCard.jsx';
import { getCategories, isCategoryApiConfigured } from '../../services/categoryCatalog.js';

export default function CategorySection() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getCategories({ signal: controller.signal }).then(setCategories).catch((e) => {
      if (e.code !== 'ERR_CANCELED') setError(e.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  return <section className="home-section category-section" id="shop-by-category" aria-labelledby="category-heading">
    <Container size="wide">
      {!isCategoryApiConfigured && import.meta.env.DEV && <p className="demo-catalogue-note">Development category preview · categories are not live</p>}
      {loading ? <div className="catalogue-loading"><Spinner label="Loading categories" /><span>Loading categories</span></div>
        : error ? <p className="home-data-error" role="status">{error}</p>
          : categories.length ? <div className="category-showcase">
            <nav className="category-showcase__rail" aria-labelledby="category-heading">
              <h2 id="category-heading">Shop by category</h2>
              <ul>{categories.map((category) => <li key={category.category_id ?? category.slug ?? category.name}><Link to={category.to}>{category.name}<ArrowRight size={13} aria-hidden="true" /></Link></li>)}</ul>
              <Link className="category-showcase__all" to="/shop">Shop all <ArrowRight size={14} aria-hidden="true" /></Link>
            </nav>
            <div className="category-grid" aria-label="Featured categories">{categories.slice(0, 4).map((category, index) => <CategoryCard key={category.category_id ?? category.slug ?? category.name} category={category} index={index} />)}</div>
          </div> : <p className="home-data-empty">Published categories will appear here.</p>}
    </Container>
  </section>;
}
