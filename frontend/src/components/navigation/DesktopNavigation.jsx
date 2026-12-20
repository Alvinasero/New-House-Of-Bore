import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { NavLink, Link } from 'react-router-dom';
import navigation from '../../config/navigation.js';
import { getCategories } from '../../services/categoryCatalog.js';
import { isPrimaryNavigationCategory } from '../../utils/navigationCategories.js';

export default function DesktopNavigation() {
  const [shopOpen, setShopOpen] = useState(false);
  const [categoryLinks, setCategoryLinks] = useState([]);
  useEffect(() => { let active = true; getCategories().then((categories) => { if (active && categories.length) setCategoryLinks(categories); }).catch(() => {}); return () => { active = false; }; }, []);

  const renderLinks = (duplicate = false) => (
    <div className="desktop-navigation__sequence" aria-hidden={duplicate || undefined} inert={duplicate || undefined}>
      {navigation.map((item) => item.hasCategories ? (
        <div className="desktop-navigation__shop" key={item.to} onMouseEnter={() => setShopOpen(true)} onMouseLeave={() => setShopOpen(false)} onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setShopOpen(false);
        }} onKeyDown={(event) => {
          if (event.key === 'Escape') { setShopOpen(false); event.currentTarget.querySelector('button')?.focus(); }
        }}>
          <NavLink to={item.to} className={({ isActive }) => `desktop-navigation__link ${isActive || shopOpen ? 'is-active' : ''}`}>{item.label}</NavLink>
          <button className="category-toggle" type="button" aria-label="Browse shop categories" aria-haspopup="true" aria-expanded={shopOpen} onClick={() => setShopOpen((current) => !current)} onFocus={() => setShopOpen(true)}>
            <ChevronDown size={13} aria-hidden="true" />
          </button>
          <div className={`category-dropdown ${shopOpen ? 'category-dropdown--open' : ''}`}>
            <p className="category-dropdown__eyebrow">Explore the edit</p>
            <Link to="/shop" onClick={() => setShopOpen(false)}>Shop all</Link>
            {categoryLinks.filter((category) => !isPrimaryNavigationCategory(category)).map((category) => <Link key={category.category_id ?? category.slug ?? category.to} to={category.to} onClick={() => setShopOpen(false)}>{category.label ?? category.name}</Link>)}
          </div>
        </div>
      ) : (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `desktop-navigation__link ${isActive ? 'is-active' : ''} ${item.isAdmin ? 'desktop-navigation__link--admin' : ''}`}>
          {item.label}
        </NavLink>
      ))}
    </div>
  );

  return (
    <nav className="desktop-navigation" aria-label="Main navigation" tabIndex="0">
      <div className="desktop-navigation__track">
        {renderLinks()}
        {renderLinks(true)}
      </div>
    </nav>
  );
}
