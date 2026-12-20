import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import StoreHeader from '../components/navigation/StoreHeader.jsx';
import StoreFooter from '../components/footer/StoreFooter.jsx';

export default function StoreLayout() {
  const location = useLocation();
  const { pathname } = location;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="store-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <StoreHeader />
      <main className="store-layout__main" id="main-content" tabIndex="-1"><Outlet /></main>
      <StoreFooter />
    </div>
  );
}
