import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const fallbackFashionImage = 'https://images.unsplash.com/photo-1630697550133-94d69d4a7f7a?auto=format&fit=crop&w=1000&q=85';

export default function CategoryCard({ category, index }) {
  return (
    <Link className={`category-card category-card--${index + 1}`} to={category.to} aria-label={`Explore ${category.name}`}>
      <div className="category-card__image"><img src={category.image || fallbackFashionImage} alt={category.alt || category.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackFashionImage; }} /></div>
      <div className="category-card__caption">
        <div><span className="category-card__index">0{index + 1}</span><h3>{category.name}</h3><p>{category.label}</p></div>
        <span className="category-card__arrow"><ArrowUpRight size={17} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}
