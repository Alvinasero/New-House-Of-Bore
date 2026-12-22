import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowRight, House, LogOut, MapPin, Package, UserRound, Bell } from 'lucide-react';
import Container from '../components/common/Container.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const accountLinks = [
  { to: '/account', label: 'Overview', Icon: House, end: true },
  { to: '/account/orders', label: 'My orders', Icon: Package },
  { to: '/account/profile', label: 'Personal information', Icon: UserRound },
  { to: '/account/addresses', label: 'My addresses', Icon: MapPin },
  { to: '/account/communication', label: 'Communication', Icon: Bell },
];

export default function AccountLayout() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutMessage, setLogoutMessage] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const firstName = customer?.first_name || 'there';

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setLogoutMessage('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutMessage(error.message || 'We could not confirm sign out with customer services.');
    } finally { setIsLoggingOut(false); }
  };

  return <section className="account-page"><Container size="wide">
    <div className="account-page__intro"><p className="eyebrow">HOUSE OF BORE · YOUR ACCOUNT</p><h1 className="type-page">Hello, {firstName}</h1><p>Manage your details and delivery preferences in one place.</p></div>
    {logoutMessage && <p className="account-inline-message" role="alert">{logoutMessage}</p>}
    <div className="account-layout">
      <aside className="account-sidebar" aria-label="Account sections">
        <nav className="account-navigation">{accountLinks.map(({ to, label, Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `account-navigation__link${isActive ? ' is-active' : ''}`}><Icon size={17} strokeWidth={1.6} aria-hidden="true" /><span>{label}</span><ArrowRight className="account-navigation__arrow" size={14} aria-hidden="true" /></NavLink>)}</nav>
        <button className="account-logout" type="button" onClick={handleLogout} disabled={isLoggingOut}><LogOut size={16} aria-hidden="true" />{isLoggingOut ? 'Signing out...' : 'Sign out'}</button>
        <Link className="account-sidebar__shop" to="/shop">Continue shopping <ArrowRight size={14} aria-hidden="true" /></Link>
      </aside>
      <main className="account-content"><Outlet /></main>
    </div>
  </Container></section>;
}
