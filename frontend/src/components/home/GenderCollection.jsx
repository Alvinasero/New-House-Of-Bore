import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function GenderCollection({ collection, variant = 'men' }) {
  return (
    <section className={`gender-collection gender-collection--${variant}`} aria-labelledby={`${variant}-collection-title`}>
      <div className="gender-collection__image"><img src={collection.image} alt={collection.alt} loading="lazy" /><span className="gender-collection__image-caption">{collection.eyebrow}</span></div>
      <div className="gender-collection__copy">
        <p className="eyebrow">{collection.eyebrow}</p>
        <h2 id={`${variant}-collection-title`}>{collection.title}</h2>
        <p>{collection.description}</p>
        <Link className="button button--outline" to={collection.to}>Explore the collection <ArrowUpRight size={16} /></Link>
      </div>
    </section>
  );
}
