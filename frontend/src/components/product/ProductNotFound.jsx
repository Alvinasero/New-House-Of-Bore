import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../common/Container.jsx';

export default function ProductNotFound({ message = '' }) {
  return <section className="product-not-found"><Container size="narrow">
    <p className="eyebrow">HOUSE OF BORE - PRODUCT</p>
    <h1 className="type-page">This piece is not available.</h1>
    <p className="body-copy">{message || 'The product may have been removed or the link may be incorrect.'}</p>
    <Link className="button button--primary" to="/shop">Return to Shop All</Link>
  </Container></section>;
}
