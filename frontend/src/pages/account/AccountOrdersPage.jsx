import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, Package, Search } from 'lucide-react';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import { orderService } from '../../services/orderService.js';
import { deliveryOf, deliveryStatus, itemImage, itemName, orderDate, orderItems, orderStatus, orderTotal, paymentStatus } from '../../utils/orderDisplay.js';

const filters = ['all', 'pending', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const labels = { all: 'All orders', pending: 'Pending', processing: 'Processing', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState([]); const [pagination, setPagination] = useState({ page: 1, total_pages: 1 });
  const [filter, setFilter] = useState('all'); const [sort, setSort] = useState('newest'); const [searchInput, setSearchInput] = useState(''); const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback((page = 1) => {
    let active = true; setLoading(true); setError('');
    orderService.list({ page, limit: 10, status: filter, search, sort }).then((result) => { if (!active) return; setOrders(result.orders); setPagination(result.pagination); })
      .catch((requestError) => { if (active) setError(requestError.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filter, search, sort]);
  useEffect(() => load(1), [load]);
  const submitSearch = (event) => { event.preventDefault(); setSearch(searchInput.trim()); };
  const page = Number(pagination.page) || 1; const pageCount = Number(pagination.total_pages ?? pagination.pages) || 1;

  return <section className="account-subpage account-orders" aria-labelledby="orders-heading">
    <header className="account-section-heading"><p className="eyebrow">ORDER HISTORY</p><h2 id="orders-heading" className="type-subheading">My orders</h2><p>Review order and delivery updates provided by customer services.</p></header>
    <div className="account-order-tools">
      <form className="account-order-search" onSubmit={submitSearch}><label className="sr-only" htmlFor="order-search">Search order number</label><Search size={17} aria-hidden="true" /><input id="order-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by order number" /><button className="button button--outline" type="submit">Search</button></form>
      <label className="account-order-sort">Sort <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
    </div>
    <div className="account-order-filters" role="group" aria-label="Filter orders">{filters.map((key) => <button key={key} type="button" className={filter === key ? 'is-active' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>{labels[key]}</button>)}</div>
    {error && <AuthMessage tone="error">{error}</AuthMessage>}
    {loading ? <div className="account-order-skeletons" aria-label="Loading orders">{[1, 2, 3].map((key) => <div className="account-order-skeleton" key={key} />)}</div> : orders.length ? <>
      <div className="account-order-results" aria-live="polite">{orders.map((order) => {
        const id = order.order_id; const items = orderItems(order); const first = items[0]; const delivery = deliveryOf(order);
        return <article className="account-order-card account-order-card--rich" key={id}>
          <div className="account-order-card__image">{first && itemImage(first) ? <img src={itemImage(first)} alt="" loading="lazy" /> : <Package size={23} aria-hidden="true" />}</div>
          <div className="account-order-card__main"><div className="account-order-card__heading"><h3>Order {order.order_number || id}</h3><span>{orderDate(order.created_at ?? order.order_date)}</span></div>
            <p>{items.length} {items.length === 1 ? 'item' : 'items'} · {orderTotal(order)}</p><div className="account-order-card__badges"><span>Order: {orderStatus(order)}</span><span>Payment: {paymentStatus(order)}</span><span>Delivery: {deliveryStatus(order)}</span></div>
            {first && <p className="account-order-card__product">{itemName(first)}{items.length > 1 ? ` + ${items.length - 1} more` : ''}</p>}
            <div className="account-order-card__actions">{id ? <Link to={`/account/orders/${encodeURIComponent(id)}`}>View details <ArrowRight size={14} /></Link> : <span>Order details unavailable</span>}{id && (delivery || order.delivery_status) && <Link to={`/account/orders/${encodeURIComponent(id)}/tracking`}><MapPin size={14} /> Track order</Link>}</div>
          </div>
        </article>;
      })}</div>
      {pageCount > 1 && <nav className="account-order-pagination" aria-label="Order history pages"><button className="button button--outline" type="button" disabled={page <= 1} onClick={() => load(page - 1)}><ArrowLeft size={14} /> Previous</button><span>Page {page} of {pageCount}</span><button className="button button--outline" type="button" disabled={page >= pageCount} onClick={() => load(page + 1)}>Next <ArrowRight size={14} /></button></nav>}
    </> : <div className="account-empty-state"><Package size={27} aria-hidden="true" /><h3>{search || filter !== 'all' ? 'No matching orders' : 'No orders to show'}</h3><p>{search || filter !== 'all' ? 'Try another order number or filter.' : 'Your account order history will appear here when available.'}</p><Link className="button button--outline" to="/shop">Continue shopping <ArrowRight size={14} /></Link></div>}
  </section>;
}
