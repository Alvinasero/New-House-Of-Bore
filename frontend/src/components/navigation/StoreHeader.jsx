import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import storeSettings from '../../config/storeSettings.js';
import AnnouncementBar from './AnnouncementBar.jsx';
import DesktopNavigation from './DesktopNavigation.jsx';
import HeaderActions from './HeaderActions.jsx';
import MobileNavigation from './MobileNavigation.jsx';
import SearchOverlay from './SearchOverlay.jsx';
import MiniCartDrawer from '../cart/MiniCartDrawer.jsx';
import BrandLogo from '../common/BrandLogo.jsx';

export default function StoreHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let previousY = window.scrollY;
    const updateScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 24);

      if (currentY <= 24) {
        setHidden(false);
      } else if (currentY - previousY > 3) {
        setHidden(true);
      } else if (previousY - currentY > 3) {
        setHidden(false);
      }

      previousY = currentY;
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);
  const openCart = useCallback(() => setCartOpen(true), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  return (
    <>
      <AnnouncementBar message={storeSettings.announcement} />
      <header className={`store-header ${scrolled ? 'store-header--scrolled' : ''} ${hidden ? 'store-header--hidden' : ''}`}>
        <div className="store-header__inner container container--wide">
          <MobileNavigation onSearchOpen={openSearch} onCartOpen={openCart} />
          <Link className="store-wordmark" to="/" aria-label="House of Bore home"><BrandLogo /></Link>
          <DesktopNavigation />
          <HeaderActions onSearchOpen={openSearch} onCartOpen={openCart} />
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MiniCartDrawer open={cartOpen} onClose={closeCart} />
    </>
  );
}
