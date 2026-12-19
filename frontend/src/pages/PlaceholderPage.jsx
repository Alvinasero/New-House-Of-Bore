import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Container from '../components/common/Container.jsx';

export default function PlaceholderPage({ title }) {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <section className="route-placeholder">
      <Container size="narrow">
        <p className="eyebrow">HOUSE OF BORE · {isHome ? 'COMING SOON' : 'IN PROGRESS'}</p>
        <h1 className="type-page">{isHome ? 'A considered wardrobe.' : title}</h1>
        <p className="body-copy">{isHome ? 'The storefront is taking shape. Explore the navigation and design foundation while the next stage is prepared.' : 'This destination is part of the storefront navigation and will be developed in a later step.'}</p>
        <Link className="route-placeholder__link" to="/design-system">View the design system preview <span aria-hidden="true">→</span></Link>
      </Container>
    </section>
  );
}
