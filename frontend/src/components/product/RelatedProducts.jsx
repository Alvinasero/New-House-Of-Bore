import React from 'react';
import Container from '../common/Container.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import ProductCard from '../home/ProductCard.jsx';
import { getRelatedProducts } from '../../services/productCatalog.js';

export default function RelatedProducts({ products, product }) {
  const related = getRelatedProducts(products, product, 4);
  if (!related.length) return null;
  return <section className="related-products" aria-labelledby="related-products-heading">
    <Container size="wide">
      <SectionHeading titleId="related-products-heading" eyebrow="A FEW MORE CONSIDERED PIECES" title="You may also like" />
      <div className="catalogue-product-grid related-products__grid">{related.map((item) => <ProductCard key={item.product_id} product={item} variant="catalogue" />)}</div>
    </Container>
  </section>;
}
