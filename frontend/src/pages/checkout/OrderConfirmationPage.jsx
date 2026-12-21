import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CircleHelp, PackageCheck } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import Container from '../../components/common/Container.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { checkoutService } from '../../services/checkoutService.js';
import storeSettings from '../../config/storeSettings.js';
import { isPaymentSuccessful, paymentStatusLabel } from '../../utils/paymentStatus.js';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const displayPayment = (method) => ({ mpesa: 'M-PESA', card: 'Card', paypal: 'PayPal' }[String(method || '').toLowerCase()] || method || 'Not supplied');
function deliveryAddress(order) {
  const raw = order.delivery_address ?? order.deliveryAddress ?? order.address;
  if (typeof raw === 'string') { try { return JSON.parse(raw); } catch { return null; } }
  return raw && typeof raw === 'object' ? raw : null;
}

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { isAuthenticated } = useAuth();
  const { clearCheckout } = useCheckout();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    checkoutService.getOrderConfirmation(orderNumber).then((confirmedOrder) => {
      if (!active) return;
      setOrder(confirmedOrder);
      clearCheckout();
    }).catch((requestError) => { if (active) setError(requestError.message || 'We could not confirm this order.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderNumber, clearCheckout]);

  if (loading) return <div className="order-confirmation"><Container size="narrow"><div className="checkout-inline-loading"><Spinner label="Checking order confirmation" /> Checking your order with customer services…</div></Container></div>;
  if (!order) return <div className="order-confirmation"><Container size="narrow"><div className="order-confirmation__panel"><CircleHelp size={30} aria-hidden="true" /><p className="eyebrow">ORDER STATUS</p><h1>We couldn’t confirm this order</h1><p>{error || 'This order reference has not been confirmed by customer services.'}</p><CheckoutNotice tone="info">No order confirmation is shown until the server returns a confirmed order record.</CheckoutNotice><div className="order-confirmation__actions"><Link className="button button--outline" to="/shop">Continue shopping</Link><Link className="checkout-text-link" to="/contact">Contact customer support <ArrowRight size={14} /></Link></div></div></Container></div>;

  const address = deliveryAddress(order);
  const orderItems = order.order_items ?? order.items ?? [];
  const status = order.status ?? order.order_status ?? 'Status supplied by customer services';
  const paymentStatus = order.payment_status ?? 'Status supplied by payment services';
  const paymentIsSuccessful = isPaymentSuccessful(paymentStatus);
  const paymentIsPending = ['unpaid', 'pending'].includes(String(paymentStatus).toLowerCase());
  const total = Number(order.total_amount);
  return <div className="order-confirmation"><Container size="narrow">
    <section className="order-confirmation__panel" aria-labelledby="confirmation-title">
      <span className="order-confirmation__icon">{paymentIsSuccessful ? <BadgeCheck size={28} aria-hidden="true" /> : <CircleHelp size={28} aria-hidden="true" />}</span><p className="eyebrow">HOUSE OF BORE · ORDER {order.order_number}</p><h1 id="confirmation-title">{paymentIsSuccessful ? 'Payment confirmed' : paymentIsPending ? 'Order received' : 'Order status'}</h1><p>{paymentIsSuccessful ? 'Payment services have confirmed your payment. We’ll share delivery updates using the contact details provided at checkout.' : paymentIsPending && order.payment_method === 'mpesa' ? 'Your order is ready. Complete the M-PESA prompt on your phone to confirm payment.' : paymentIsPending ? 'Your order has been created. Payment is still pending.' : 'The order exists, but payment services have not confirmed a successful payment. Check the payment status to continue.'}</p>
      <div className="order-confirmation__status"><div><span>Order status</span><strong>{status}</strong></div><div><span>Payment status</span><strong>{paymentStatusLabel(paymentStatus)}</strong></div></div>
      <div className="order-confirmation__section"><h2><PackageCheck size={17} /> Order details</h2><p>Order number <strong>{order.order_number}</strong></p><p>Payment method <strong>{displayPayment(order.payment_method)}</strong></p>{Number.isFinite(total) && <p>Order total <strong>{currency.format(total)}</strong></p>}
        {orderItems.length > 0 && <ul className="order-confirmation__items">{orderItems.map((item) => <li key={item.order_item_id ?? item.variant_id}><span>{item.product_name ?? item.name ?? 'Order item'} × {item.quantity}</span><strong>{Number.isFinite(Number(item.subtotal)) ? currency.format(Number(item.subtotal)) : ''}</strong></li>)}</ul>}
      </div>
      {address && <div className="order-confirmation__section"><h2>Delivery address</h2><p>{address.recipient_name} · {address.phone}</p><p>{[address.address_details, address.area, address.town, address.county].filter(Boolean).join(', ')}</p></div>}
      <div className="order-confirmation__next"><h2>{paymentIsSuccessful ? 'What happens next?' : paymentIsPending ? 'Payment status' : 'Payment needs attention'}</h2><p>{paymentIsSuccessful ? 'Your payment status has been confirmed. Delivery updates will follow as they become available.' : paymentIsPending && order.payment_method === 'mpesa' ? 'Payment is confirmed only after the payment service verifies the transaction.' : paymentIsPending ? 'Your selected payment preference is saved with the order. No payment provider was contacted.' : 'Payment status is shown above exactly as returned by payment services. You can check again or retry if the provider reports a retryable failure.'}</p></div>
      <div className="order-confirmation__actions">{!paymentIsSuccessful && order.payment_method === 'mpesa' && <Link className="button button--primary" to={`/payment/${encodeURIComponent(order.order_number)}`}>{paymentIsPending ? 'Continue to M-PESA' : 'Check payment status'} <ArrowRight size={15} /></Link>}<Link className="button button--outline" to="/shop">Continue shopping <ArrowRight size={15} /></Link>{isAuthenticated && <Link className="button button--outline" to="/account/orders">View my orders</Link>}</div>
      <p className="order-confirmation__support">Need help? <Link to="/contact">Contact customer support</Link>{storeSettings.email && <> · <a href={`mailto:${storeSettings.email}`}>{storeSettings.email}</a></>}</p>
    </section>
  </Container></div>;
}
