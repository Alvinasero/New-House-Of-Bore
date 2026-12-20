import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import StoreHeader from '../components/navigation/StoreHeader.jsx';
import StoreFooter from '../components/footer/StoreFooter.jsx';
import AuthRequiredModal from '../components/auth/AuthRequiredModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { safeReturnDestination } from '../utils/returnDestination.js';

function isPublicPath(path) { return ['/', '/login', '/register', '/forgot-password', '/admin/login'].includes(path) || path.startsWith('/admin'); }

export default function StoreLayout() {
  const location = useLocation();
  const { pathname } = location;
  const { isAuthenticated } = useAuth();
  const [destination, setDestination] = useState('/');
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    const intercept = (event) => {
      if (isAuthenticated || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest?.('a[href]');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const target = new URL(anchor.href, window.location.origin);
      if (target.origin !== window.location.origin || isPublicPath(target.pathname)) return;
      event.preventDefault();
      setDestination(safeReturnDestination(`${target.pathname}${target.search}${target.hash}`));
      setGateOpen(true);
    };
    document.addEventListener('click', intercept, true);
    return () => document.removeEventListener('click', intercept, true);
  }, [isAuthenticated]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="store-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <StoreHeader />
      <main className="store-layout__main" id="main-content" tabIndex="-1"><Outlet /></main>
      <StoreFooter />
      <AuthRequiredModal open={gateOpen} destination={destination} onClose={() => setGateOpen(false)} />
    </div>
  );
}
