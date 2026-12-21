import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import CheckoutField from '../../components/checkout/CheckoutField.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { authService } from '../../services/authService.js';
import { checkoutService, isCheckoutApiConfigured } from '../../services/checkoutService.js';
import counties from '../../data/kenyanCounties.js';
import { validateKenyanPhone, validateRequired } from '../../utils/customerValidation.js';

export function deliveryOptionKey(option) {
  return String(option.delivery_option_id ?? option.delivery_id ?? option.id ?? `${option.delivery_zone_id ?? ''}:${option.delivery_method ?? option.method ?? option.name ?? ''}`);
}

function addressValues(address, fallbackName = '', fallbackPhone = '') {
  return {
    recipient_name: address.recipient_name ?? fallbackName,
    phone: address.phone ?? fallbackPhone,
    county: address.county ?? '',
    town: address.town ?? '',
    area: address.area ?? '',
    address_details: address.address_details ?? address.street_address ?? '',
    delivery_instructions: address.delivery_instructions ?? '',
  };
}

function validateAddress(address) {
  const errors = {
    recipient_name: validateRequired(address.recipient_name, 'Recipient name'),
    phone: validateKenyanPhone(address.phone),
    county: validateRequired(address.county, 'County'),
    town: validateRequired(address.town, 'Town or city'),
    address_details: validateRequired(address.address_details, 'Building or street details'),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

export default function DeliveryStep() {
  const { address, customer, savedAddressId, deliverySelectionId, deliveryOptions, deliveryZone, completedStages, updateAddress, updateCheckout, markComplete, updateDeliveryQuote } = useCheckout();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [errors, setErrors] = useState({});
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteTone, setQuoteTone] = useState('info');
  const countyOptions = useMemo(() => [{ value: '', label: 'Select a county' }, ...counties.map((county) => ({ value: county, label: county }))], []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    setAddressesLoading(true);
    authService.getAddresses().then((result) => {
      if (!active) return;
      const list = Array.isArray(result) ? result : [];
      setSavedAddresses(list);
      const defaultAddress = list.find((item) => item.is_default);
      if (defaultAddress && !address.county && !savedAddressId) {
        updateAddress(addressValues(defaultAddress), { preserveSavedId: true });
        updateCheckout({ savedAddressId: String(defaultAddress.address_id) });
      }
    })
      .catch((error) => { if (active) setAddressError(error.message || 'Saved addresses could not be loaded. You can enter a new address below.'); })
      .finally(() => { if (active) setAddressesLoading(false); });
    return () => { active = false; };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!address.county || !address.town.trim()) {
      updateDeliveryQuote({ options: [], zone: null });
      setQuoteMessage('Add your county and town to check configured delivery options.');
      setQuoteTone('info');
      setQuoteLoading(false);
      return undefined;
    }
    let active = true;
    setQuoteLoading(true);
    const timer = window.setTimeout(async () => {
      if (!isCheckoutApiConfigured) {
        updateDeliveryQuote({ options: [], zone: null });
        setQuoteMessage('Delivery zones and fees have not been configured. Delivery charges will not be estimated here.');
        setQuoteTone('info');
        setQuoteLoading(false);
        return;
      }
      setQuoteLoading(true);
      try {
        const quote = await checkoutService.getDeliveryOptions({ county: address.county, town: address.town.trim() });
        if (!active) return;
        const options = Array.isArray(quote.options) ? quote.options : [];
        updateDeliveryQuote({ ...quote, options });
        if (!options.some((option) => deliveryOptionKey(option) === String(deliverySelectionId))) updateCheckout({ deliverySelectionId: '' });
        setQuoteMessage(options.length ? `${options.length} delivery option${options.length === 1 ? '' : 's'} available for ${address.town.trim()}.` : 'No delivery method is configured for this destination yet.');
        setQuoteTone(options.length ? 'success' : 'info');
      } catch (error) {
        if (!active) return;
        updateDeliveryQuote({ options: [], zone: null });
        updateCheckout({ deliverySelectionId: '' });
        setQuoteMessage(error.message || 'Delivery availability could not be calculated.');
        setQuoteTone('info');
      } finally { if (active) setQuoteLoading(false); }
    }, 350);
    return () => { active = false; window.clearTimeout(timer); };
  }, [address.county, address.town, updateDeliveryQuote, updateCheckout]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    updateAddress({ [name]: value });
    setErrors((current) => ({ ...current, [name]: '' }));
    if (name === 'county' || name === 'town') updateCheckout({ deliverySelectionId: '' });
  };

  const chooseSavedAddress = (id) => {
    const selected = savedAddresses.find((item) => String(item.address_id) === String(id));
    if (!selected) {
      updateCheckout({ savedAddressId: '' });
      updateAddress(addressValues({}, [customer.first_name, customer.last_name].filter(Boolean).join(' '), customer.phone));
      return;
    }
    updateAddress(addressValues(selected), { preserveSavedId: true });
    updateCheckout({ savedAddressId: String(selected.address_id), deliverySelectionId: '' });
    setErrors({});
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateAddress(address);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    markComplete('delivery');
    navigate('/checkout/payment');
  };

  if (!completedStages.includes('information')) return <Navigate to="/checkout/information" replace />;

  return <section className="checkout-step">
    <div className="checkout-step__section-heading"><h2>Where should we deliver?</h2><p>Delivery availability and charges depend on your destination.</p></div>
    {!isAuthenticated && <CheckoutNotice>Enter the address where you would like your order delivered.</CheckoutNotice>}
    {addressError && <CheckoutNotice>{addressError}</CheckoutNotice>}
    {isAuthenticated && addressesLoading && <p className="checkout-inline-loading"><Spinner size="sm" label="Loading saved addresses" /> Checking your saved addresses…</p>}
    {isAuthenticated && savedAddresses.length > 0 && <div className="checkout-saved-addresses"><CheckoutField id="saved-address" label="Use a saved address" as="select" value={savedAddressId} onChange={(event) => chooseSavedAddress(event.target.value)} options={[{ value: '', label: 'Enter a new delivery address' }, ...savedAddresses.map((item) => ({ value: String(item.address_id), label: `${item.recipient_name || 'Saved address'} · ${[item.town, item.county].filter(Boolean).join(', ')}${item.is_default ? ' · Default' : ''}` }))]} /><p>Choose an address to fill the delivery form. You can edit it for this order.</p></div>}

    <form className="checkout-form" onSubmit={onSubmit} noValidate>
      <div className="checkout-form__grid">
        <CheckoutField id="delivery-recipient" name="recipient_name" label="Recipient full name" autoComplete="name" value={address.recipient_name} onChange={handleChange} error={errors.recipient_name} required />
        <CheckoutField id="delivery-phone" name="phone" label="Delivery phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={address.phone} onChange={handleChange} error={errors.phone} required />
        <CheckoutField id="delivery-county" name="county" label="County" as="select" value={address.county} onChange={handleChange} error={errors.county} options={countyOptions} required />
        <CheckoutField id="delivery-town" name="town" label="Town or city" autoComplete="address-level2" value={address.town} onChange={handleChange} error={errors.town} required />
        <CheckoutField id="delivery-area" name="area" label="Area or estate" autoComplete="address-line2" value={address.area} onChange={handleChange} />
        <CheckoutField id="delivery-details" name="address_details" label="Street, building or delivery directions" autoComplete="street-address" value={address.address_details} onChange={handleChange} error={errors.address_details} required />
        <CheckoutField id="delivery-instructions" name="delivery_instructions" label="Additional delivery instructions" as="textarea" value={address.delivery_instructions} onChange={handleChange} placeholder="Optional directions to help the courier find you" />
      </div>
      <section className="delivery-options" aria-labelledby="delivery-options-title">
        <div className="delivery-options__heading"><span className="delivery-options__icon"><MapPin size={17} /></span><div><h3 id="delivery-options-title">Delivery method</h3><p>Options are calculated for your selected destination.</p></div></div>
        {quoteLoading ? <p className="checkout-inline-loading"><Spinner size="sm" label="Checking delivery options" /> Checking delivery availability…</p> : <CheckoutNotice tone={quoteTone}>{quoteMessage}</CheckoutNotice>}
        {deliveryZone?.zone_name && <p className="delivery-zone-label">Delivery zone: {deliveryZone.zone_name}</p>}
        {deliveryOptions.length > 0 && <div className="delivery-method-list">{deliveryOptions.map((option) => {
          const key = deliveryOptionKey(option);
          const unavailable = option.is_available === false || option.is_active === false || option.availability_status === 'unavailable';
          const method = option.delivery_method ?? option.method ?? option.name ?? 'Delivery';
          const fee = option.delivery_fee ?? option.fee;
          return <label key={key} className={`delivery-method${deliverySelectionId === key ? ' is-selected' : ''}${unavailable ? ' is-unavailable' : ''}`}>
            <input type="radio" name="delivery-method" value={key} checked={deliverySelectionId === key} disabled={unavailable || quoteLoading} onChange={() => updateCheckout({ deliverySelectionId: key })} />
            <span className="delivery-method__copy"><strong>{method}</strong><small>{option.description || 'Delivery service configured for this destination.'}{option.estimated_days ? ` · Estimated ${option.estimated_days} day${Number(option.estimated_days) === 1 ? '' : 's'}` : ''}</small>{unavailable && <em>Currently unavailable</em>}</span>
            <span className="delivery-method__fee">{Number.isFinite(Number(fee)) ? new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(fee)) : 'Fee pending'}</span>
          </label>;
        })}</div>}
      </section>
      <div className="checkout-step__actions"><Link className="checkout-text-link" to="/checkout/information"><ArrowLeft size={14} /> Back to information</Link><Button type="submit">Continue to payment <ArrowRight size={16} aria-hidden="true" /></Button></div>
    </form>
  </section>;
}
