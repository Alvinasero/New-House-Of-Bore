import React from 'react';
import { Outlet } from 'react-router-dom';
import StoreHeader from '../components/navigation/StoreHeader.jsx';
import StoreFooter from '../components/footer/StoreFooter.jsx';

export default function StoreLayout() {
  return (
    <div className="store-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <StoreHeader />
      <main className="store-layout__main" id="main-content" tabIndex="-1"><Outlet /></main>
      <StoreFooter />
    </div>
  );
}
