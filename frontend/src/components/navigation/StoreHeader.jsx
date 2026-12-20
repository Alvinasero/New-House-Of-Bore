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
import AuthRequiredModal from '../auth/AuthRequiredModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function StoreHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [gateDestination, setGateDestination] = useState('/');
  const [gateOpen, setGateOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);
  const requestAccess = useCallback((path) => {
    if (isAuthenticated) return true;
    setGateDestination(path);
    setGateOpen(true);
    return false;
  }, [isAuthenticated]);
  const openCart = useCallback(() => { if (requestAccess('/cart')) setCartOpen(true); }, [requestAccess]);
  const openSearch = useCallback(() => { if (requestAccess('/search')) setSearchOpen(true); }, [requestAccess]);
  const closeCart = useCallback(() => setCartOpen(false), []);

  return (
    <>
      <AnnouncementBar message={storeSettings.announcement} />
      <header className={`store-header ${scrolled ? 'store-header--scrolled' : ''}`}>
        <div className="store-header__inner container container--wide">
          <MobileNavigation onSearchOpen={openSearch} onCartOpen={openCart} />
          <Link className="store-wordmark" to="/" aria-label="House of Bore home"><BrandLogo /></Link>
          <DesktopNavigation />
          <HeaderActions onSearchOpen={openSearch} onCartOpen={openCart} />
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MiniCartDrawer open={cartOpen} onClose={closeCart} />
      <AuthRequiredModal open={gateOpen} destination={gateDestination} onClose={() => setGateOpen(false)} />
    </>
  );
}
