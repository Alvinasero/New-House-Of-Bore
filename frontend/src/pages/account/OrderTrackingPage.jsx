import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, PackageCheck, RefreshCw } from 'lucide-react';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { orderService } from '../../services/orderService.js';
import { orderDate } from '../../utils/orderDisplay.js';

export default function OrderTrackingPage() {
  const { orderId } = useParams(); const [tracking, setTracking] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = () => { setLoading(true); setError(''); orderService.tracking(orderId).then(setTracking).catch((e) => setError(e.message)).finally(() => setLoading(false)); };
  useEffect(() => { let active = true; orderService.tracking(orderId).then((result) => { if (active) setTracking(result); }).catch((e) => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [orderId]);
  const events = tracking?.events ?? []; const currentStatus = tracking?.delivery?.delivery_status ?? tracking?.delivery?.status;
  return <section className="account-subpage order-tracking" aria-labelledby="tracking-title">
    <div className="order-detail__back"><Link to={`/account/orders/${encodeURIComponent(orderId)}`}><ArrowLeft size={14} /> Order details</Link><button className="button button--outline" type="button" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
    <header className="account-section-heading"><p className="eyebrow">DELIVERY UPDATES</p><h2 className="type-subheading" id="tracking-title">Track your order</h2><p>Tracking details appear here when provided by delivery services.</p></header>
    {error && <AuthMessage tone="error">{error}</AuthMessage>}
    {loading ? <div className="account-loading"><Spinner label="Loading tracking updates" /> Checking delivery updates…</div> : <>
      {currentStatus && <div className="tracking-current"><span className="tracking-current__icon"><PackageCheck size={20} /></span><div><span>Current delivery status</span><strong>{currentStatus}</strong>{tracking.delivery?.tracking_number && <small>Tracking reference: {tracking.delivery.tracking_number}</small>}</div></div>}
      {events.length ? <ol className="tracking-timeline">{events.map((event, index) => <li className="tracking-timeline__event" key={event.delivery_event_id ?? event.event_id ?? `${event.status}-${event.event_at ?? event.created_at}-${index}`}><span className="tracking-timeline__marker" aria-hidden="true" /><div className="tracking-timeline__content"><div><h3>{event.status ?? 'Delivery update'}</h3><time dateTime={event.event_at ?? event.created_at}>{orderDate(event.event_at ?? event.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</time></div>{event.location && <p className="tracking-timeline__location"><MapPin size={14} /> {event.location}</p>}{event.description && <p>{event.description}</p>}</div></li>)}</ol> : <div className="account-empty-state"><PackageCheck size={25} aria-hidden="true" /><h3>Tracking updates are not available yet</h3><p>Delivery services have not provided tracking events for this order. Check again later or contact support for assistance.</p></div>}
      <Link className="account-panel__link" to={`/contact?order=${encodeURIComponent(orderId)}`}>Contact support about this delivery</Link>
    </>}
  </section>;
}
