import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge.jsx';
import { getProductCategoryName } from '../../services/productCatalog.js';

const fallbackImage = 'https://images.unsplash.com/photo-1630697550133-94d69d4a7f7a?auto=format&fit=crop&w=900&q=85';

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0,
});

export default function ProductCard({ product, variant = 'home' }) {
  const detailPath = `/product/${product.slug}`;
  const isCatalogue = variant === 'catalogue';
  const variants = product.product_variants ?? [];
  const quantity = variants.reduce((total, item) => total + (item.inventories ?? []).reduce((sum, inventory) => sum + Math.max(0, Number(inventory.quantity_available) - Number(inventory.quantity_reserved)), 0), 0);
  const inventoryKnown = variants.some((variantItem) => Array.isArray(variantItem.inventories) && variantItem.inventories.length > 0);
  const originalPrice = product.original_price;
  const discount = originalPrice ? Math.round((1 - product.base_price / originalPrice) * 100) : null;

  if (isCatalogue) {
    return (
      <article className="home-product-card catalogue-product-card">
        <Link className="home-product-card__media catalogue-product-card__media" to={detailPath} aria-label={`View ${product.name}`}>
          <img src={product.image || fallbackImage} alt={product.alt || product.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }} />
          <span className="catalogue-card__badges">
            {product.is_new && <Badge tone="olive">New arrival</Badge>}
            {discount && <Badge tone="clay">{discount}% off</Badge>}
          </span>
          <span className="home-product-card__view">View product <ArrowUpRight size={15} aria-hidden="true" /></span>
        </Link>
        <div className="home-product-card__meta">
          <div><p className="home-product-card__category">{getProductCategoryName(product)}</p><Link to={detailPath} className="home-product-card__name">{product.name}</Link></div>
          <div className="catalogue-card__pricing"><p className="home-product-card__price">{currency.format(product.base_price)}</p>{originalPrice && <del>{currency.format(originalPrice)}</del>}</div>
        </div>
        <p className={`catalogue-card__stock ${quantity ? 'is-available' : 'is-unavailable'}`}>{product.is_demo ? `Sample status: ${quantity ? 'in stock' : 'out of stock'}` : inventoryKnown ? (quantity ? 'In stock' : 'Out of stock') : 'Availability at checkout'}</p>
        {product.is_demo && <p className="home-product-card__demo-note">Demonstration price and inventory</p>}
      </article>
    );
  }

  return (
    <article className="home-product-card">
      <Link className="home-product-card__media" to={detailPath} aria-label={`View ${product.name}`}>
          <img src={product.image || fallbackImage} alt={product.alt || product.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }} />
          {product.is_demo && <Badge className="home-product-card__badge" tone="neutral">Demo sample</Badge>}
        <span className="home-product-card__view">View item <ArrowUpRight size={15} aria-hidden="true" /></span>
      </Link>
      <div className="home-product-card__meta">
        <div><p className="home-product-card__category">{product.category}</p><Link to={detailPath} className="home-product-card__name">{product.name}</Link></div>
        <p className="home-product-card__price">{currency.format(product.base_price ?? product.priceKes)}</p>
      </div>
      {product.is_demo && <p className="home-product-card__demo-note">Demonstration price</p>}
    </article>
  );
}
