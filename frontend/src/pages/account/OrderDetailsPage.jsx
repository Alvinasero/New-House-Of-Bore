import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, PackageCheck, Printer, RotateCw } from 'lucide-react';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { orderService } from '../../services/orderService.js';
import { deliveryOf, deliveryStatus, itemImage, itemLineTotal, itemName, orderCurrency, orderDate, orderItems, orderStatus, orderTotal, paymentStatus } from '../../utils/orderDisplay.js';

function parseAddress(value) { if (typeof value === 'string') { try { return JSON.parse(value); } catch { return null; } } return value && typeof value === 'object' ? value : null; }
function money(value) { return Number.isFinite(Number(value)) ? orderCurrency.format(Number(value)) : 'Not provided'; }

export default function OrderDetailsPage() {
  const { orderId } = useParams(); const [order, setOrder] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false); const [reason, setReason] = useState('Changed my mind'); const [details, setDetails] = useState(''); const [cancelBusy, setCancelBusy] = useState(false); const [notice, setNotice] = useState('');
  const refresh = useCallback(async () => { setError(''); const result = await orderService.get(orderId); setOrder(result); return result; }, [orderId]);
  useEffect(() => { let active = true; orderService.get(orderId).then((result) => { if (active) setOrder(result); }).catch((e) => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [orderId]);
  const items = useMemo(() => orderItems(order), [order]); const delivery = deliveryOf(order); const address = parseAddress(order?.delivery_address ?? delivery?.delivery_address ?? order?.address);
  const cancelEligible = order?.cancellation_eligible === true || order?.can_cancel === true;

  const submitCancellation = async (event) => {
    event.preventDefault(); if (!cancelEligible || cancelBusy) return;
    setCancelBusy(true); setNotice(''); setError('');
    try { await orderService.cancel(orderId, { reason, details: details.trim() }); const updated = await refresh(); setNotice(updated.order_status === 'cancelled' ? 'Customer services confirmed that the order was cancelled.' : 'Cancellation was submitted. The order status shown below is the latest returned by customer services.'); setCancelOpen(false); }
    catch (e) { setError(e.message || 'The cancellation request could not be completed.'); }
    finally { setCancelBusy(false); }
  };

  if (loading) return <section className="account-loading"><Spinner label="Loading order" /> Retrieving order details…</section>;
  if (!order) return <section className="account-subpage"><AuthMessage tone="error">{error || 'This order is not available in your account.'}</AuthMessage><Link className="checkout-text-link" to="/account/orders"><ArrowLeft size={14} /> Back to orders</Link></section>;

  return <section className="account-subpage order-detail" aria-labelledby="order-detail-title">
    <div className="order-detail__back"><Link to="/account/orders"><ArrowLeft size={14} /> My orders</Link><button className="button button--outline" type="button" onClick={() => window.print()}><Printer size={15} /> Print receipt</button></div>
    {error && <AuthMessage tone="error">{error}</AuthMessage>}{notice && <AuthMessage tone="info">{notice}</AuthMessage>}
    <header className="account-section-heading"><p className="eyebrow">ORDER DETAILS · {order.order_number}</p><h2 id="order-detail-title" className="type-subheading">Your order</h2><p>Placed {orderDate(order.created_at ?? order.order_date)} · {items.length} {items.length === 1 ? 'item' : 'items'}</p></header>
    <div className="order-detail__statuses"><div><span>Order</span><strong>{orderStatus(order)}</strong></div><div><span>Payment</span><strong>{paymentStatus(order)}</strong></div><div><span>Delivery</span><strong>{deliveryStatus(order)}</strong></div></div>
    <section className="order-detail__section"><h3><PackageCheck size={17} /> Items in this order</h3>{items.length ? <div className="order-detail__items">{items.map((item, index) => <article className="order-detail-item" key={item.order_item_id ?? `${item.variant_id}-${index}`}>
      <div className="order-detail-item__image">{itemImage(item) ? <img src={itemImage(item)} alt="" /> : <PackageCheck size={20} aria-hidden="true" />}</div>
      <div className="order-detail-item__copy">{item.slug || item.product_slug ? <Link to={`/product/${encodeURIComponent(item.slug ?? item.product_slug)}`}>{itemName(item)}</Link> : <strong>{itemName(item)}</strong>}<span>{[item.sku && `SKU ${item.sku}`, item.size && `Size ${item.size}`, item.color && `Colour ${item.color}`].filter(Boolean).join(' · ') || 'Product options not supplied'}</span><span>Qty {item.quantity ?? '—'} · Unit price {money(item.unit_price ?? item.price)}</span></div>
      <strong className="order-detail-item__total">{money(itemLineTotal(item))}</strong>
    </article>)}</div> : <p className="account-form-note">Item details were not provided by order services.</p>}</section>
    <section className="order-detail__section"><h3>Order summary</h3><dl className="order-financials"><div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div><div><dt>Discount</dt><dd>{money(order.discount_amount ?? order.discount)}</dd></div><div><dt>Delivery</dt><dd>{money(order.delivery_fee)}</dd></div>{order.tax_amount != null && <div><dt>Tax</dt><dd>{money(order.tax_amount)}</dd></div>}<div className="order-financials__total"><dt>Total</dt><dd>{orderTotal(order)}</dd></div>{order.amount_paid != null && <div><dt>Amount paid</dt><dd>{money(order.amount_paid)}</dd></div>}{order.outstanding_balance != null && <div><dt>Outstanding</dt><dd>{money(order.outstanding_balance)}</dd></div>}</dl></section>
    <div className="order-detail__columns">
      <section className="order-detail__section"><h3><MapPin size={17} /> Delivery</h3>{delivery && <p><strong>{delivery.delivery_method ?? delivery.method ?? 'Delivery method unavailable'}</strong></p>}{address ? <p>{[address.recipient_name, address.phone, address.address_details, address.area, address.town, address.county].filter(Boolean).join(', ')}</p> : <p>Delivery address was not included in the order details.</p>}{delivery?.tracking_number && <p>Tracking reference <strong>{delivery.tracking_number}</strong></p>}<Link className="account-panel__link" to={`/account/orders/${encodeURIComponent(orderId)}/tracking`}>View delivery tracking <ArrowRight size={14} /></Link></section>
      <section className="order-detail__section"><h3>Payment</h3><p>Provider <strong>{order.payment?.provider ?? order.provider ?? order.payment_method ?? 'Not provided'}</strong></p><p>Reference <strong>{order.payment?.transaction_code ?? order.transaction_code ?? 'Not provided'}</strong></p><p>Paid on <strong>{order.payment?.paid_at ? orderDate(order.payment.paid_at, { dateStyle: 'medium', timeStyle: 'short' }) : order.payment_date ? orderDate(order.payment_date, { dateStyle: 'medium', timeStyle: 'short' }) : 'Not provided'}</strong></p><p>Status <strong>{paymentStatus(order)}</strong></p><p>Transaction amount <strong>{money(order.payment?.amount ?? order.amount_paid)}</strong></p></section>
    </div>
    <section className="order-detail__support"><h3>Need help with this order?</h3><p>Contact customer support and include this order reference: <strong>{order.order_number}</strong>.</p><Link className="account-panel__link" to={`/contact?order=${encodeURIComponent(order.order_number ?? orderId)}`}>Contact support <ArrowRight size={14} /></Link></section>
    {cancelEligible && <div className="order-detail__cancel"><p>Customer services has marked this order as eligible for cancellation.</p><button className="button button--outline" type="button" onClick={() => setCancelOpen(true)}>Request cancellation</button></div>}
    {cancelOpen && <div className="order-cancel-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !cancelBusy) setCancelOpen(false); }}><section className="order-cancel-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-title"><h3 id="cancel-title">Request order cancellation</h3><p>Customer services will check this request against the latest order status. Any refund is handled by customer services.</p><form onSubmit={submitCancellation}><label>Reason<select value={reason} onChange={(event) => setReason(event.target.value)}><option>Changed my mind</option><option>Ordered by mistake</option><option>Delivery timing no longer works</option><option>Other</option></select></label>{reason === 'Other' && <label>Details<textarea value={details} onChange={(event) => setDetails(event.target.value)} rows="3" maxLength="500" /></label>}<div className="order-detail__cancel-actions"><button className="button button--outline" type="button" disabled={cancelBusy} onClick={() => setCancelOpen(false)}>Keep order</button><button className="button button--primary" type="submit" disabled={cancelBusy}>{cancelBusy ? <><RotateCw size={15} className="spin" /> Sending request…</> : 'Submit request'}</button></div></form></section></div>}
  </section>;
}
