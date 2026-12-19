import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, UserRound } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import CheckoutField from '../../components/checkout/CheckoutField.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { validateEmail, validateKenyanPhone, validateRequired } from '../../utils/customerValidation.js';

function validateCustomer(customer) {
  const errors = {
    first_name: validateRequired(customer.first_name, 'First name'),
    last_name: validateRequired(customer.last_name, 'Last name'),
    email: validateEmail(customer.email),
    phone: validateKenyanPhone(customer.phone),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

export default function InformationStep() {
  const { customer, updateCustomer, markComplete } = useCheckout();
  const { customer: accountCustomer, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isLoading || !isAuthenticated || !accountCustomer) return;
    updateCustomer({
      first_name: customer.first_name || accountCustomer.first_name || '',
      last_name: customer.last_name || accountCustomer.last_name || '',
      email: customer.email || accountCustomer.email || '',
      phone: customer.phone || accountCustomer.phone || '',
    });
  // Populate only when session restoration completes; user edits stay in checkout state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated, accountCustomer]);

  const onChange = (event) => { updateCustomer({ [event.target.name]: event.target.value }); setErrors((current) => ({ ...current, [event.target.name]: '' })); };
  const onSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateCustomer(customer);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    markComplete('information');
    navigate('/checkout/delivery');
  };

  return <section className="checkout-step">
    <div className="checkout-step__section-heading"><h2>Contact details</h2>{isAuthenticated ? <p><UserRound size={14} /> Signed in to your House of Bore account.</p> : <p>Checkout as a guest, or <Link to="/login" state={{ from: { pathname: '/checkout/information' } }}>sign in</Link> to use your account details.</p>}</div>
    {!isAuthenticated && <CheckoutNotice tone="info">Guest checkout is available. Account creation during checkout is not connected yet.</CheckoutNotice>}
    <form className="checkout-form" onSubmit={onSubmit} noValidate>
      <div className="checkout-form__grid">
        <CheckoutField id="checkout-first-name" name="first_name" label="First name" autoComplete="given-name" value={customer.first_name} onChange={onChange} error={errors.first_name} required />
        <CheckoutField id="checkout-last-name" name="last_name" label="Last name" autoComplete="family-name" value={customer.last_name} onChange={onChange} error={errors.last_name} required />
        <CheckoutField id="checkout-email" name="email" label="Email address" type="email" inputMode="email" autoComplete="email" value={customer.email} onChange={onChange} error={errors.email} required />
        <CheckoutField id="checkout-phone" name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={customer.phone} onChange={onChange} error={errors.phone} required />
      </div>
      <div className="checkout-step__actions"><span className="checkout-step__reassurance">You can review your details before placing an order.</span><Button type="submit">Continue to delivery <ArrowRight size={16} aria-hidden="true" /></Button></div>
    </form>
  </section>;
}
