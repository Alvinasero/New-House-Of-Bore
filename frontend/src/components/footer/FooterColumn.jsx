import React from 'react';
import { Link } from 'react-router-dom';

export default function FooterColumn({ title, links }) {
  return (
    <section className="footer-column" aria-label={title}>
      <h2>{title}</h2>
      <ul>{links.map(({ label, to }) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
    </section>
  );
}
