import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, CreditCard, Smartphone } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import CheckoutField from '../../components/checkout/CheckoutField.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { paymentService, isPaymentApiConfigured } from '../../services/paymentService.js';
import { validateKenyanPhone } from '../../utils/customerValidation.js';

const previewMethods = [
  { code: 'mpesa', name: 'M-PESA', description: 'A secure payment prompt will be sent to your phone when payment services are connected.', icon: Smartphone },
  { code: 'card', name: 'Card', description: 'Visa and Mastercard will be handled by a secure payment provider. Card details are not collected here.', icon: CreditCard },
  { code: 'paypal', name: 'PayPal', description: 'Continue with PayPal when the payment provider is configured.', icon: BadgeCheck },
];
const methodCode = (method) => String(method.code ?? method.method ?? method.id ?? '').toLowerCase();

export default function PaymentStep() {
  const { completedStages, customer, paymentMethod, mpesaPhone, updateCheckout, markComplete } = useCheckout();
  const navigate = useNavigate();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(isPaymentApiConfigured);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [selectError, setSelectError] = useState('');

  useEffect(() => {
    let active = true;
    if (!isPaymentApiConfigured) { setMethods(previewMethods); setLoading(false); return () => { active = false; }; }
    paymentService.getAvailableMethods().then((result) => {
      if (!active) return;
      const configured = Array.isArray(result) ? result.filter((method) => method && methodCode(method) && method.is_active !== false) : [];
      setMethods(configured);
      if (!configured.some((method) => methodCode(method) === paymentMethod)) updateCheckout({ paymentMethod: '' });
    }).catch((requestError) => { if (active) setError(requestError.message || 'Payment methods could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [updateCheckout]);

  if (!completedStages.includes('information')) return <Navigate to="/checkout/information" replace />;
  if (!completedStages.includes('delivery')) return <Navigate to="/checkout/delivery" replace />;

  const selectMethod = (method) => {
    const code = methodCode(method);
    updateCheckout({ paymentMethod: code, ...(code === 'mpesa' && !mpesaPhone ? { mpesaPhone: customer.phone } : {}) });
    setSelectError('');
  };
  const onSubmit = (event) => {
    event.preventDefault();
    if (!paymentMethod) { setSelectError('Choose a payment method to continue.'); return; }
    if (paymentMethod === 'mpesa') {
      const validation = validateKenyanPhone(mpesaPhone || customer.phone);
      setPhoneError(validation);
      if (validation) return;
    }
    markComplete('payment');
    navigate('/checkout/review');
  };

  return <section className="checkout-step">
    <div className="checkout-step__section-heading"><h2>How would you like to pay?</h2><p>Choose a payment method. Payment is not taken on this page.</p></div>
    {!isPaymentApiConfigured && <CheckoutNotice>Payment methods below are previews. Payment initiation is not connected, and no payment will be taken.</CheckoutNotice>}
    {error && <CheckoutNotice tone="error">{error}</CheckoutNotice>}
    {loading ? <p className="checkout-inline-loading"><Spinner size="sm" label="Loading payment methods" /> Loading available payment methods…</p> : methods.length ? <form className="checkout-form" onSubmit={onSubmit} noValidate>
      <fieldset className="payment-method-list"><legend className="sr-only">Choose a payment method</legend>
        {methods.map((method) => {
          const code = methodCode(method);
          const Icon = method.icon ?? (code.includes('mpesa') ? Smartphone : code.includes('card') ? CreditCard : BadgeCheck);
          return <label key={code} className={`payment-method${paymentMethod === code ? ' is-selected' : ''}`}>
            <input type="radio" name="payment-method" value={code} checked={paymentMethod === code} onChange={() => selectMethod(method)} />
            <span className="payment-method__icon"><Icon size={20} aria-hidden="true" /></span>
            <span className="payment-method__copy"><strong>{method.name ?? method.label ?? code.toUpperCase()}</strong><small>{method.description ?? 'Payment option configured by House of Bore.'}</small></span>
            {method.is_active === false && <span className="payment-method__pending">Unavailable</span>}
          </label>;
        })}
      </fieldset>
      {selectError && <p className="checkout-field__error" role="alert">{selectError}</p>}
      {paymentMethod === 'mpesa' && <div className="payment-instructions"><h3>M-PESA</h3><p>Enter the phone number that should receive the payment prompt. The secure STK Push will be connected through the payment service.</p><CheckoutField id="mpesa-phone" label="M-PESA phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={mpesaPhone} onChange={(event) => { updateCheckout({ mpesaPhone: event.target.value }); setPhoneError(''); }} error={phoneError} required /></div>}
      {paymentMethod === 'card' && <div className="payment-instructions"><h3>Card payment</h3><p>Visa and Mastercard payments will be redirected to a secure payment provider. This checkout does not collect card number, expiry date or security code.</p></div>}
      {paymentMethod === 'paypal' && <div className="payment-instructions"><h3>PayPal</h3><p>You will be redirected to PayPal after the secure payment integration is configured.</p></div>}
      <div className="checkout-step__actions"><Link className="checkout-text-link" to="/checkout/delivery"><ArrowLeft size={14} /> Back to delivery</Link><Button type="submit">Review your order <ArrowRight size={16} aria-hidden="true" /></Button></div>
    </form> : <CheckoutNotice>No payment methods are currently configured for checkout.</CheckoutNotice>}
  </section>;
}
