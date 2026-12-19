import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Package, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { authService } from '../../services/authService.js';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import { orderService } from '../../services/orderService.js';
import { orderStatus } from '../../utils/orderDisplay.js';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });

export default function AccountOverview() {
  const { customer } = useAuth();
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderStats, setOrderStats] = useState({ orders: [], total: 0 });
  const statsAreComplete = orderStats.total <= orderStats.orders.length;
  const statusCount = (matches) => statsAreComplete ? orderStats.orders.filter((order) => matches(orderStatus(order).toLowerCase())).length : '—';

  useEffect(() => {
    let active = true;
    Promise.all([orderService.list({ limit: 100 }), authService.getAddresses()]).then(([orderResult, addressResult]) => {
      if (!active) return;
      setOrders(orderResult.orders.slice(0, 3));
      setOrderStats({ orders: orderResult.orders, total: Number(orderResult.pagination?.total ?? orderResult.pagination?.total_count ?? orderResult.orders.length) });
      setAddresses(Array.isArray(addressResult) ? addressResult : []);
    }).catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  return <div className="account-overview">
    <header className="account-section-heading"><p className="eyebrow">OVERVIEW</p><h2 className="type-subheading">Your account</h2><p>A quick look at the details connected to your customer account.</p></header>
    {error && <AuthMessage tone="info">{error}</AuthMessage>}
    <section className="account-order-metrics" aria-label="Order summary"><div><span>Total orders</span><strong>{isLoading ? '—' : orderStats.total}</strong></div><div><span>Active orders</span><strong>{isLoading ? '—' : statusCount((status) => ['pending', 'processing', 'shipped', 'in transit', 'in_transit', 'out for delivery', 'out_for_delivery'].includes(status))}</strong></div><div><span>Completed orders</span><strong>{isLoading ? '—' : statusCount((status) => status === 'delivered' || status === 'completed')}</strong></div><div><span>Pending payments</span><strong>{isLoading || !statsAreComplete ? '—' : orderStats.orders.filter((order) => ['pending', 'processing', 'initiated', 'awaiting_payment'].includes(String(order.payment_status ?? '').toLowerCase().replace(/[ -]/g, '_'))).length}</strong></div></section>
    <section className="account-summary-card" aria-labelledby="account-summary-title">
      <div className="account-summary-card__heading"><div><p className="eyebrow">PERSONAL INFORMATION</p><h3 id="account-summary-title">Your details</h3></div><Link to="/account/profile" aria-label="Edit personal information"><ArrowRight size={17} /></Link></div>
      <div className="account-summary-card__details">
        <p><span>Name</span><strong>{[customer?.first_name, customer?.last_name].filter(Boolean).join(' ') || 'Not provided'}</strong></p>
        <p><Mail size={15} aria-hidden="true" /><strong>{customer?.email || 'Not provided'}</strong></p>
        <p><Phone size={15} aria-hidden="true" /><strong>{customer?.phone || 'Not provided'}</strong></p>
        <p><span>Email status</span><strong>{customer?.email_verified == null ? 'Status unavailable' : customer.email_verified ? 'Verified' : 'Not verified'}</strong></p>
      </div>
    </section>
    <div className="account-overview__grid">
      <section className="account-summary-card" aria-labelledby="recent-orders-title">
        <div className="account-summary-card__heading"><div><p className="eyebrow">YOUR PURCHASES</p><h3 id="recent-orders-title">Recent orders</h3></div><Link to="/account/orders" aria-label="View all orders"><ArrowRight size={17} /></Link></div>
        {isLoading ? <p className="account-empty-note">Loading order history...</p> : orders.length ? <ul className="account-order-list">{orders.map((order) => <li key={order.order_id}><span><strong>{order.order_number || 'Order'}</strong><small>{order.order_status || 'Status unavailable'}</small></span><span>{Number.isFinite(Number(order.total_amount)) ? currency.format(Number(order.total_amount)) : '—'}</span></li>)}</ul> : <div className="account-placeholder"><Package size={19} aria-hidden="true" /><p>Your order history will appear here when available.</p><Link to="/shop">Explore the collection <ArrowRight size={13} /></Link></div>}
      </section>
      <section className="account-summary-card" aria-labelledby="saved-addresses-title">
        <div className="account-summary-card__heading"><div><p className="eyebrow">DELIVERY DETAILS</p><h3 id="saved-addresses-title">Saved addresses</h3></div><Link to="/account/addresses" aria-label="Manage addresses"><ArrowRight size={17} /></Link></div>
        {isLoading ? <p className="account-empty-note">Loading saved addresses...</p> : addresses.length ? <ul className="account-address-preview">{addresses.slice(0, 2).map((address) => <li key={address.address_id}><MapPin size={16} aria-hidden="true" /><span><strong>{address.recipient_name}</strong><small>{[address.area, address.town, address.county].filter(Boolean).join(', ')}</small>{address.is_default && <em>Default delivery address</em>}</span></li>)}</ul> : <div className="account-placeholder"><MapPin size={19} aria-hidden="true" /><p>No delivery addresses have been added.</p><Link to="/account/addresses">Add an address <ArrowRight size={13} /></Link></div>}
      </section>
    </div>
  </div>;
}
