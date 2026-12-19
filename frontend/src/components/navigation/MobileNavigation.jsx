import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import MobileMenuDrawer from './MobileMenuDrawer.jsx';

export default function MobileNavigation({ onSearchOpen, onCartOpen }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="mobile-navigation-trigger icon-link" type="button" onClick={() => setOpen(true)} aria-label="Open navigation menu" aria-haspopup="dialog">
        <Menu size={21} strokeWidth={1.55} aria-hidden="true" />
      </button>
      <MobileMenuDrawer open={open} onClose={() => setOpen(false)} onSearchOpen={onSearchOpen} onCartOpen={onCartOpen} />
    </>
  );
}
