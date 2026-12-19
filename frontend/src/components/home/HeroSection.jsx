import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import homepageContent from '../../data/homepage.js';

export default function HeroSection() {
  const { hero } = homepageContent;

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero__copy">
        <p className="eyebrow"><span className="home-hero__rule" />{hero.eyebrow}</p>
        <h1 id="home-hero-title">A considered wardrobe <em>for everyday living.</em></h1>
        <p className="home-hero__description">{hero.description}</p>
        <div className="home-hero__actions">
          <Link className="button button--primary button--lg" to="/women">Shop Women <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link className="button button--light button--lg" to="/men">Shop Men <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="home-hero__foot"><span>01 — THE EVERYDAY COLLECTION</span><span>CONSIDERED, ALWAYS</span></div>
      </div>
      <figure className="home-hero__visual">
        <img src={hero.image} alt={hero.alt} fetchPriority="high" decoding="async" />
        <figcaption><span>AN EVERYDAY STUDY</span><span>HOUSE OF BORE · 01</span></figcaption>
        <span className="home-hero__image-label" aria-hidden="true">FORM / FEELING / FUNCTION</span>
      </figure>
    </section>
  );
}
