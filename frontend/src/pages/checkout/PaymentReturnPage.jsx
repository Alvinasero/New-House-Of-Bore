import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import Container from '../../components/common/Container.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { paymentService } from '../../services/paymentService.js';
import { paymentProviderCode } from '../../utils/paymentStatus.js';
import BrandLogo from '../../components/common/BrandLogo.jsx';

const allowedReturnFields = ['transaction_id', 'tx_ref', 'status', 'reference', 'token', 'PayerID', 'paymentId', 'cancel', 'error'];

export default function PaymentReturnPage() {
  const { provider: rawProvider } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const provider = paymentProviderCode(rawProvider);
  const orderNumber = search.get('order') || search.get('order_number') || '';

  useEffect(() => {
    let active = true;
    if (!orderNumber || !['flutterwave', 'paypal'].includes(provider)) {
      setError('This payment return is missing a valid order reference or provider. No payment status has been assumed.');
      return () => { active = false; };
    }
    const returnParameters = {};
    for (const key of allowedReturnFields) {
      const value = search.get(key);
      if (value) returnParameters[key] = value;
    }
    paymentService.verifyProviderReturn(orderNumber, provider, returnParameters)
      .then(() => { if (active) navigate(`/payment/${encodeURIComponent(orderNumber)}`, { replace: true }); })
      .catch((requestError) => { if (active) setError(requestError.message || 'The payment provider return could not be verified.'); });
    return () => { active = false; };
  }, [orderNumber, provider, search, navigate]);

  return <div className="payment-page"><Container size="narrow">
    <div className="payment-topline"><Link className="checkout-wordmark" to="/" aria-label="House of Bore home"><BrandLogo variant="dark" /></Link><span><ShieldCheck size={14} /> Secure payment verification</span></div>
    <section className="payment-panel" aria-live="polite">
      <p className="eyebrow">PAYMENT RETURN</p>
      <h1>{error ? 'Payment status needs attention' : 'Verifying your payment'}</h1>
      {error ? <><CheckoutNotice tone="error">{error}</CheckoutNotice><p className="payment-return-copy">A return from a provider does not confirm payment. Check the order status with payment services before trying again.</p><div className="payment-actions"><Link className="button button--primary" to={orderNumber ? `/payment/${encodeURIComponent(orderNumber)}` : '/shop'}>{orderNumber ? 'Check payment status' : 'Continue shopping'} <ArrowRight size={15} /></Link><Link className="checkout-text-link" to="/contact">Contact support</Link></div></> : <div className="checkout-inline-loading"><Spinner label="Verifying payment" /> The provider response is being checked by payment services. This page will show the order status when verification finishes.</div>}
    </section>
  </Container></div>;
}
