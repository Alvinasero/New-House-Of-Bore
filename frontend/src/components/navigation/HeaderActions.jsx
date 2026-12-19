import React from 'react';
import { Search, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import CartIndicator from './CartIndicator.jsx';

export default function HeaderActions({ onSearchOpen, onNavigate, onCartOpen, compact = false }) {
  const { isAuthenticated = false } = useAuth();
  const accountPath = isAuthenticated ? '/account' : '/login';

  return (
    <div className={`header-actions ${compact ? 'header-actions--compact' : ''}`}>
      <button className="icon-link" type="button" onClick={onSearchOpen} aria-label="Search the store">
        <Search size={19} strokeWidth={1.55} aria-hidden="true" />
      </button>
      <Link className="icon-link" to={accountPath} onClick={onNavigate} aria-label={isAuthenticated ? 'Your account' : 'Sign in'}>
        <UserRound size={19} strokeWidth={1.55} aria-hidden="true" />
      </Link>
      <CartIndicator onNavigate={onNavigate} onOpen={onCartOpen} />
    </div>
  );
}
