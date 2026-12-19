import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/common/Container.jsx';

export default function NotFoundPage() {
  return <section className="product-not-found"><Container size="narrow">
    <p className="eyebrow">404 · HOUSE OF BORE</p>
    <h1 className="type-page">We couldn’t find that page.</h1>
    <p className="body-copy">The address may have changed. Browse the collection to find your way.</p>
    <Link className="button button--primary" to="/shop">Explore the collection</Link>
  </Container></section>;
}
