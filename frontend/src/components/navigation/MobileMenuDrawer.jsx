import React, { useEffect, useRef, useState } from 'react';
import { Search, UserRound, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import navigation from '../../config/navigation.js';
import CartIndicator from './CartIndicator.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useBodyScrollLock from '../../hooks/useBodyScrollLock.js';
import { getCategories } from '../../services/categoryCatalog.js';
import { isPrimaryNavigationCategory } from '../../utils/navigationCategories.js';
import BrandLogo from '../common/BrandLogo.jsx';

export default function MobileMenuDrawer({ open, onClose, onSearchOpen, onCartOpen }) {
  const dialogRef = useRef(null);
  const { isAuthenticated = false } = useAuth();
  const accountPath = isAuthenticated ? '/account' : '/login';
  const [categories, setCategories] = useState([]);
  useEffect(() => { let active = true; getCategories().then((result) => { if (active) setCategories(result); }).catch(() => {}); return () => { active = false; }; }, []);
  useBodyScrollLock(open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="mobile-drawer" aria-label="Mobile navigation" onClose={onClose} onClick={(event) => {
      if (event.target === dialogRef.current) onClose();
    }}>
      <div className="mobile-drawer__panel">
        <div className="mobile-drawer__header">
          <Link className="store-wordmark store-wordmark--drawer" to="/" onClick={onClose} aria-label="House of Bore home"><BrandLogo variant="dark" /></Link>
          <button className="icon-link" type="button" onClick={onClose} aria-label="Close navigation"><X size={21} /></button>
        </div>
        <nav className="mobile-drawer__links" aria-label="Mobile main navigation" tabIndex="0">
          <div className="mobile-drawer__track">
            {[false, true].map((duplicate) => <div className="mobile-drawer__sequence" key={String(duplicate)} aria-hidden={duplicate || undefined} inert={duplicate || undefined}>
              {navigation.map((item) => <NavLink key={item.to} to={item.to} end={item.end} onClick={onClose} className={({ isActive }) => `mobile-drawer__link ${isActive ? 'is-active' : ''} ${item.isAdmin ? 'mobile-drawer__link--admin' : ''}`}>{item.label}</NavLink>)}
              {categories.filter((category) => !isPrimaryNavigationCategory(category)).map((category) => <NavLink key={category.category_id ?? category.slug} to={category.to} onClick={onClose} className={({ isActive }) => `mobile-drawer__link ${isActive ? 'is-active' : ''}`}>{category.name}</NavLink>)}
            </div>)}
          </div>
        </nav>
        <div className="mobile-drawer__actions">
          <button className="mobile-drawer__action" type="button" onClick={() => { onClose(); onSearchOpen(); }}><Search size={19} />Search</button>
          <Link className="mobile-drawer__action mobile-account-link" to={accountPath} onClick={onClose}><UserRound size={19} />{isAuthenticated ? 'Your account' : 'Sign in'}</Link>
          <CartIndicator className="mobile-drawer__action" onNavigate={onClose} onOpen={() => { onClose(); onCartOpen(); }} label="Shopping bag" />
        </div>
        <p className="mobile-drawer__footnote">A considered wardrobe, made for everyday living.</p>
      </div>
    </dialog>
  );
}
