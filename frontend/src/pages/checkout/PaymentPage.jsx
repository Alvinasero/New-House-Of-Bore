import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, Clock3, ExternalLink, LockKeyhole, RefreshCw, ShieldCheck, Smartphone } from 'lucide-react';
import Container from '../../components/common/Container.jsx';
import Button from '../../components/common/Button.jsx';
import CheckoutField from '../../components/checkout/CheckoutField.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { isPaymentApiConfigured, paymentService } from '../../services/paymentService.js';
import { isPaymentSuccessful, normalizePaymentStatus, paymentProviderCode, paymentStatusLabel } from '../../utils/paymentStatus.js';
import BrandLogo from '../../components/common/BrandLogo.jsx';
import { validateKenyanPhone } from '../../utils/customerValidation.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthRequiredModal from '../../components/auth/AuthRequiredModal.jsx';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });
const methodLabel = (value) => ({ mpesa: 'M-PESA', flutterwave: 'Flutterwave', card: 'Card', paypal: 'PayPal' }[paymentProviderCode(value)] || value || 'Not supplied');
const statusIcon = (status) => status === 'successful' ? CheckCircle2 : ['failed', 'cancelled', 'timed_out', 'unknown', 'reconciliation_required'].includes(status) ? CircleAlert : Clock3;
const providerHostAllowed = (hostname, provider) => {
  const host = hostname.toLowerCase();
  const suffixes = provider === 'paypal' ? ['paypal.com'] : ['flutterwave.com', 'flutterwavego.com', 'ravepay.co'];
  return suffixes.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
};

function checkedProviderUrl(value, provider) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && providerHostAllowed(url.hostname, provider) ? url.toString() : null;
  } catch { return null; }
}

function resultParts(result) {
  const payment = result?.payment ?? null;
  const order = result?.order ?? null;
  const status = normalizePaymentStatus(payment?.payment_status ?? payment?.status ?? order?.payment_status);
  return { payment, order, status };
}

function amountAndCurrencyMatch(order, payment) {
  const amount = Number(payment?.amount);
  const orderAmount = Number(order?.total_amount);
  const paymentCurrency = String(payment?.currency ?? '').toUpperCase();
  const expectedCurrency = String(order?.currency ?? 'KES').toUpperCase();
  return Number.isFinite(amount) && Number.isFinite(orderAmount)
    && Math.round(amount * 100) === Math.round(orderAmount * 100)
    && Boolean(paymentCurrency) && paymentCurrency === expectedCurrency;
}

export default function PaymentPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const { customer, mpesaPhone, updateCheckout } = useCheckout();
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState('unknown');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [message, setMessage] = useState('');
  const [paymentPhone, setPaymentPhone] = useState(mpesaPhone || customer.phone || '');
  const [instructions, setInstructions] = useState('');
  const [polling, setPolling] = useState(false);
  const [pollNotice, setPollNotice] = useState(false);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const operationLock = useRef(false);
  const pollAttempts = useRef(0);

  const loadOrder = useCallback(async () => {
    if (!isPaymentApiConfigured) throw new Error('Secure payment services are not connected. No payment status can be verified.');
    const result = await paymentService.getOrderPayment(orderNumber);
    if (!result.order?.order_number || result.order.order_number !== orderNumber) throw new Error('This order reference could not be verified.');
    setOrder(result.order);
    setPayment(result.payment);
    let nextStatus = normalizePaymentStatus(result.payment?.payment_status ?? result.payment?.status ?? result.order.payment_status);
    if (nextStatus === 'successful' && !amountAndCurrencyMatch(result.order, result.payment)) {
      nextStatus = 'unknown';
      setError('Payment services returned a successful status without a matching verified amount and currency. Contact support before proceeding.');
    }
    setStatus(nextStatus);
    const payerPhone = result.payment?.phone ?? result.payment?.payer_phone ?? result.order.payment_phone ?? result.order.customer_phone;
    if (payerPhone) setPaymentPhone((current) => current || payerPhone);
    return { ...result, status: nextStatus };
  }, [orderNumber]);

  useEffect(() => {
    let active = true;
    loadOrder().then((result) => { if (active && ['pending', 'processing'].includes(result.status) && result.payment) setPolling(true); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Payment details could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadOrder]);

  const paymentId = payment?.payment_id ?? payment?.id ?? '';
  const checkStatus = useCallback(async ({ manual = false } = {}) => {
    if (checking) return;
    setChecking(true);
    if (manual) { setError(''); setPollNotice(false); pollAttempts.current = 0; }
    try {
      if (!paymentId) return;
      const result = await paymentService.getPaymentStatus(paymentId);
      const parts = resultParts(result);
      if (parts.order) setOrder(parts.order);
      if (parts.payment) setPayment(parts.payment);
      setStatus(parts.status);
      if (parts.status === 'successful') {
        const currentOrder = parts.order ?? order;
        const currentPayment = parts.payment ?? payment;
        if (!amountAndCurrencyMatch(currentOrder, currentPayment)) {
          setStatus('unknown');
          setError('The payment status was returned, but its amount or currency does not match the order. Customer services must review it before we can show payment as confirmed.');
          setPolling(false);
          return;
        }
        setPolling(false);
        navigate(`/order-confirmation/${encodeURIComponent(orderNumber)}`, { replace: true });
      } else if (['failed', 'cancelled', 'refunded', 'partially_refunded', 'timed_out', 'reconciliation_required'].includes(parts.status)) {
        setPolling(false);
      }
    } catch (requestError) {
      if (manual) setError(requestError.message || 'We could not check payment status.');
    } finally { setChecking(false); }
  }, [checking, orderNumber, order, payment, paymentId, navigate]);
  useEffect(() => {
    if (!polling || !paymentId || !['pending', 'processing'].includes(status)) return undefined;
    const timer = window.setInterval(() => {
      pollAttempts.current += 1;
      if (pollAttempts.current > 12) {
        window.clearInterval(timer);
        setPolling(false);
        setPollNotice(true);
        return;
      }
      checkStatus();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [polling, paymentId, status, checkStatus]);

  const provider = useMemo(() => paymentProviderCode(payment?.provider ?? payment?.payment_method ?? order?.payment_method ?? order?.payment_provider), [payment, order]);
  const displayStatus = paymentStatusLabel(status);
  const StatusIcon = statusIcon(status);
  const amount = Number(order?.total_amount ?? payment?.amount);
  const amountText = Number.isFinite(amount) ? currency.format(amount) : 'Amount unavailable';
  const isTerminal = ['successful', 'failed', 'cancelled', 'refunded', 'partially_refunded', 'timed_out', 'reconciliation_required'].includes(status);
  const canRetry = ['failed', 'cancelled', 'timed_out'].includes(status);

  const startPayment = async ({ retry = false } = {}) => {
    if (!isAuthenticated) { setAuthGateOpen(true); return; }
    if (operationLock.current || busy) return;
    if (!order) { setError('Order details are not available.'); return; }
    if (provider === 'mpesa') {
      const validation = validateKenyanPhone(paymentPhone);
      setPhoneError(validation);
      if (validation) return;
    }
    operationLock.current = true;
    setBusy(true); setError(''); setMessage(''); setInstructions(''); setPollNotice(false); pollAttempts.current = 0;
    try {
      const request = { provider, phone: provider === 'mpesa' ? paymentPhone.trim() : undefined, paymentId, orderId: order.order_id };
      const result = retry ? await paymentService.retryPayment(orderNumber, request) : await paymentService.initiatePayment(orderNumber, request);
      if (result.payment) setPayment(result.payment);
      if (result.order) setOrder(result.order);
      if (result.instructions) setInstructions(result.instructions);
      setStatus(normalizePaymentStatus(result.payment?.payment_status ?? result.payment?.status ?? result.order?.payment_status ?? 'pending'));
      if (provider === 'mpesa') {
        updateCheckout({ mpesaPhone: paymentPhone.trim() });
        setMessage('Payment request sent. Check your phone and enter your M-PESA PIN to approve it.');
        setPolling(true);
      } else {
        const redirect = checkedProviderUrl(result.redirectUrl ?? result.payment?.checkout_url ?? result.payment?.approval_url, provider);
        if (!redirect) throw new Error('Payment services did not return a valid secure provider checkout link. No redirect was opened.');
        window.location.assign(redirect);
      }
    } catch (requestError) {
      setError(requestError.message || 'Payment could not be started. You can try again.');
      setPolling(false);
      try {
        const latest = await paymentService.getOrderPayment(orderNumber);
        setOrder(latest.order);
        setPayment(latest.payment);
        setStatus(normalizePaymentStatus(latest.payment?.payment_status ?? latest.order.payment_status));
      } catch { /* Keep the original initiation error visible. */ }
    } finally {
      operationLock.current = false;
      setBusy(false);
    }
  };

  const manuallyCheckStatus = () => { pollAttempts.current = 0; setPolling(true); return checkStatus({ manual: true }); };

  if (loading) return <div className="payment-page"><Container size="narrow"><div className="checkout-inline-loading"><Spinner label="Loading payment details" /> Retrieving order and payment status from customer services…</div></Container></div>;

  if (!order) return <div className="payment-page"><Container size="narrow"><section className="payment-panel"><p className="eyebrow">SECURE PAYMENT</p><h1>Payment details unavailable</h1><CheckoutNotice tone="error">{error || 'The order could not be verified. No payment has been started.'}</CheckoutNotice><div className="payment-actions"><Link className="button button--outline" to="/cart">Return to your bag</Link><Link className="checkout-text-link" to="/contact">Contact customer support <ArrowRight size={14} /></Link></div></section></Container></div>;

  const waitingForMpesa = provider === 'mpesa' && ['pending', 'processing'].includes(status) && Boolean(payment?.checkout_request_id);
  return <div className="payment-page"><Container size="narrow">
    <div className="payment-topline"><Link className="checkout-wordmark" to="/" aria-label="House of Bore home"><BrandLogo variant="dark" /></Link><span><LockKeyhole size={14} /> Secure payment</span></div>
    <section className={`payment-panel payment-panel--${status}`} aria-labelledby="payment-title">
      <p className="eyebrow">ORDER {order.order_number}</p><h1 id="payment-title">{isPaymentSuccessful(status) ? 'Payment confirmed' : waitingForMpesa ? 'Approve payment on your phone' : 'Complete your payment'}</h1>
      <div className="payment-amount"><span>Amount payable</span><strong>{amountText}</strong><small>{payment?.currency ?? order.currency ?? 'KES'}</small></div>
      <div className={`payment-status payment-status--${status}`} role="status"><StatusIcon size={19} aria-hidden="true" /><span><strong>{displayStatus}</strong>{status === 'pending' && <small>We are waiting for confirmation from the payment service.</small>}{status === 'processing' && <small>The payment provider is processing this transaction.</small>}{status === 'failed' && <small>The payment provider reported that this attempt did not complete.</small>}{status === 'cancelled' && <small>The payment was cancelled. You can start another attempt if available.</small>}{status === 'timed_out' && <small>No final response arrived in time. This does not mean the payment succeeded.</small>}{status === 'refunded' && <small>The payment service reports that this payment was refunded.</small>}{status === 'partially_refunded' && <small>The payment service reports a partial refund.</small>}</span></div>
      {error && <CheckoutNotice tone="error">{error}</CheckoutNotice>}
      {message && <CheckoutNotice tone="info">{message}</CheckoutNotice>}
      {pollNotice && ['pending', 'processing'].includes(status) && <CheckoutNotice>Payment is still {status}. No success has been assumed. You can check again when ready.</CheckoutNotice>}
      {waitingForMpesa && <div className="payment-waiting"><span><Smartphone size={22} /></span><div><h2>Check your phone</h2><p>We sent a payment prompt to {payment?.phone ?? paymentPhone}. Enter your M-PESA PIN on your phone. Keep this page open while the provider confirms your payment.</p></div></div>}
      {instructions && <CheckoutNotice>{instructions}</CheckoutNotice>}
      {status === 'unknown' && <CheckoutNotice>Payment status was not supplied in a recognized format. Contact support before attempting another payment.</CheckoutNotice>}
      {status === 'reconciliation_required' && <CheckoutNotice tone="error">The provider response needs a payment review. Do not start another payment prompt; contact support if you already approved this payment.</CheckoutNotice>}
      {status === 'successful' && amountAndCurrencyMatch(order, payment) && <CheckoutNotice tone="success">The payment status and matching amount and currency were returned by the backend payment service.</CheckoutNotice>}
      {provider === 'mpesa' && !isPaymentSuccessful(status) && !waitingForMpesa && !isTerminal && <div className="payment-phone-field"><CheckoutField id="payment-mpesa-phone" label="M-PESA phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={paymentPhone} onChange={(event) => { setPaymentPhone(event.target.value); setPhoneError(''); }} error={phoneError} required /></div>}
      {provider === 'mpesa' && waitingForMpesa && <p className="payment-waiting__phone">Prompt sent to {payment?.phone ?? paymentPhone}</p>}
      {error && <p className="payment-integrity-note">If you already approved a payment, check its status before retrying.</p>}
      <div className="payment-meta"><div><span>Order reference</span><strong>{order.order_number}</strong></div><div><span>Payment method</span><strong>{methodLabel(provider)}</strong></div>{payment?.transaction_code && <div><span>Transaction reference</span><strong>{payment.transaction_code}</strong></div>}</div>
      {!isPaymentSuccessful(status) && <div className="payment-actions">
        {(['pending', 'processing'].includes(status) || (status === 'unknown' && paymentId)) && <Button variant="outline" onClick={manuallyCheckStatus} disabled={checking || busy}>{checking ? <><Spinner size="sm" label="Checking status" /> Checking…</> : <><RefreshCw size={15} /> Check payment status</>}</Button>}
        {!isTerminal && (!['pending', 'processing'].includes(status) || !payment) && (status !== 'unknown' || !paymentId) && <Button onClick={() => startPayment()} disabled={busy || !provider}>{busy ? <><Spinner size="sm" label="Starting secure payment" /> Starting…</> : <>{provider === 'mpesa' ? 'Send M-PESA prompt' : `Continue to ${methodLabel(provider)}`} <ExternalLink size={15} /></>}</Button>}
        {canRetry && <Button onClick={() => startPayment({ retry: true })} disabled={busy || !provider}>{busy ? <><Spinner size="sm" label="Retrying payment" /> Retrying…</> : <>Retry payment <ArrowRight size={15} /></>}</Button>}
      </div>}
      {isPaymentSuccessful(status) && <div className="payment-actions"><Link className="button button--primary" to={`/order-confirmation/${encodeURIComponent(order.order_number)}`}>View order confirmation <ArrowRight size={15} /></Link></div>}
      <div className="payment-footer"><ShieldCheck size={16} aria-hidden="true" /><p>Payment status is checked with customer services. Provider credentials and card details are never handled on this page.</p></div>
    </section>
    <div className="payment-secondary-links"><Link to={`/order-confirmation/${encodeURIComponent(order.order_number)}`}>View order details</Link><Link to="/checkout/payment">Return to checkout</Link><Link to="/contact">Contact support</Link></div>
    <AuthRequiredModal open={authGateOpen} destination={`/payment/${encodeURIComponent(order.order_number)}`} onClose={() => setAuthGateOpen(false)} />
  </Container></div>;
}
