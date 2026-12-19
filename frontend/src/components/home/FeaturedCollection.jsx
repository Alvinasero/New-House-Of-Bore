import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import homepageContent from '../../data/homepage.js';

export default function FeaturedCollection() {
  const { featured } = homepageContent;
  return (
    <section className="featured-collection" aria-labelledby="featured-title">
      <div className="featured-collection__image"><img src={featured.image} alt={featured.alt} loading="lazy" /><span className="featured-collection__image-note">THE EVERYDAY EDIT · STUDY 02</span></div>
      <div className="featured-collection__copy">
        <p className="eyebrow">{featured.eyebrow}</p>
        <h2 id="featured-title">{featured.title}</h2>
        <p>{featured.description}</p>
        <Link className="button button--outline" to="/shop">Shop the collection <ArrowUpRight size={16} /></Link>
        <span className="featured-collection__number">02 <i /> 05</span>
      </div>
    </section>
  );
}
