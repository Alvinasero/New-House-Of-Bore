import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, BarChart3, Boxes, ChevronLeft, ChevronRight, ClipboardList, CreditCard, FolderTree, Gauge, LogOut, Menu, Package, Settings, ShoppingBag, Truck, Users, Wallet, X } from 'lucide-react';
import { useAdmin } from '../context/AdminContext.jsx';
import { canAccessAdminModule } from '../utils/adminAccess.js';

const links = [
  ['dashboard', '/admin/dashboard', 'Overview', Gauge], ['products', '/admin/products', 'Products', Package], ['categories', '/admin/categories', 'Categories', FolderTree],
  ['inventory', '/admin/inventory', 'Inventory', Boxes], ['orders', '/admin/orders', 'Orders', ShoppingBag], ['payments', '/admin/payments', 'Payments', CreditCard],
  ['deliveries', '/admin/deliveries', 'Deliveries', Truck], ['customers', '/admin/customers', 'Customers', Users], ['promotions', '/admin/promotions', 'Promotions', Wallet],
  ['reports', '/admin/reports', 'Reports', BarChart3], ['notifications', '/admin/notifications', 'Notifications', ClipboardList], ['activity', '/admin/activity', 'Activity log', Activity], ['settings', '/admin/settings', 'Settings', Settings],
];

export default function AdminLayout() {
  const { admin, logout } = useAdmin(); const navigate = useNavigate(); const location = useLocation(); const [collapsed, setCollapsed] = useState(false); const [mobileOpen, setMobileOpen] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const signOut = async () => { setBusy(true); setError(''); try { await logout(); navigate('/admin/login', { replace: true }); } catch (e) { setError(e.message || 'Sign out could not be confirmed.'); } finally { setBusy(false); } };
  return <div className={`admin-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' mobile-nav-open' : ''}`}>
    <aside className="admin-sidebar" aria-label="Administration navigation">
      <div className="admin-sidebar__brand"><Link to="/admin/dashboard"><img className="admin-brand-mark" src="/house-of-bore-mark.svg" alt="" /><span className="admin-brand-name">HOUSE OF BORE<small>ADMINISTRATION</small></span></Link><button type="button" className="admin-mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="admin-sidebar__label">WORKSPACE</div><nav>{links.filter(([module]) => canAccessAdminModule(admin, module)).map(([module, to, label, Icon]) => <NavLink key={module} to={to} title={collapsed ? label : undefined} className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`} onClick={() => setMobileOpen(false)}><Icon size={17} /><span>{label}</span></NavLink>)}</nav>
      <div className="admin-sidebar__bottom"><Link to="/" className="admin-store-link"><Package size={16} /><span>View storefront</span></Link><button className="admin-signout" type="button" onClick={signOut} disabled={busy}><LogOut size={16} /><span>{busy ? 'Signing out…' : 'Sign out'}</span></button></div>
      <button className="admin-collapse" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
    </aside>
    {mobileOpen && <button type="button" aria-label="Close navigation" className="admin-nav-scrim" onClick={() => setMobileOpen(false)} />}
    <div className="admin-main"><header className="admin-topbar"><button type="button" className="admin-menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><div className="admin-topbar__crumb">Administration <span>/</span> <strong>{links.find(([, to]) => location.pathname === to)?.[2] ?? 'Workspace'}</strong></div><div className="admin-topbar__user"><span className="admin-user-avatar">{String(admin?.full_name ?? admin?.name ?? 'A').slice(0, 1).toUpperCase()}</span><span>{admin?.full_name ?? admin?.name ?? admin?.email}<small>{String(admin?.role ?? 'Administrator').replaceAll('_', ' ')}</small></span></div></header>
      <main className="admin-content">{error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}<Outlet /></main>
    </div>
  </div>;
}
