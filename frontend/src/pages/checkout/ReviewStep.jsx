import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Package, UserRound } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import CheckoutNotice from '../../components/checkout/CheckoutNotice.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { checkoutService, isCheckoutApiConfigured } from '../../services/checkoutService.js';
import { deliveryOptionKey } from './DeliveryStep.jsx';
import { validateEmail, validateKenyanPhone, validateRequired } from '../../utils/customerValidation.js';

const paymentLabel = (code) => ({ mpesa: 'M-PESA', card: 'Card', paypal: 'PayPal' }[code] || code || 'Not selected');
const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ReviewStep() {
  const { items, orderPlaced } = useCart();
  const { customer, address, savedAddressId, deliverySelectionId, deliveryOptions, deliveryZone, paymentMethod, mpesaPhone, completedStages } = useCheckout();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverSummary, setServerSummary] = useState(null);
  const [summaryError, setSummaryError] = useState('');
  const submitLock = useRef(false);
  const selectedDelivery = deliveryOptions.find((option) => deliveryOptionKey(option) === String(deliverySelectionId)) ?? null;
  const selectedPaymentPhone = paymentMethod === 'mpesa' ? (mpesaPhone || customer.phone) : '';
  const deliveryZoneId = selectedDelivery?.delivery_zone_id ?? deliveryZone?.delivery_zone_id;

  useEffect(() => {
    if (!isCheckoutApiConfigured || !deliveryZoneId) { setServerSummary(null); setSummaryError(''); return undefined; }
    let active = true;
    checkoutService.getSummary(deliveryZoneId).then((summary) => { if (active) { setServerSummary(summary); setSummaryError(''); } })
      .catch((requestError) => { if (active) { setServerSummary(null); setSummaryError(requestError.message || 'The server could not calculate this order summary.'); } });
    return () => { active = false; };
  }, [deliveryZoneId]);

  if (!completedStages.includes('information')) return <Navigate to="/checkout/information" replace />;
  if (!completedStages.includes('delivery')) return <Navigate to="/checkout/delivery" replace />;
  if (!completedStages.includes('payment')) return <Navigate to="/checkout/payment" replace />;

  const submitOrder = async () => {
    if (submitLock.current) return;
    setError('');
    const customerErrors = [
      validateRequired(customer.first_name, 'First name'), validateRequired(customer.last_name, 'Last name'),
      validateEmail(customer.email), validateKenyanPhone(customer.phone),
    ].filter(Boolean);
    const addressErrors = [
      validateRequired(address.recipient_name, 'Recipient name'), validateKenyanPhone(address.phone),
      validateRequired(address.county, 'County'), validateRequired(address.town, 'Town or city'), validateRequired(address.address_details, 'Address details'),
    ].filter(Boolean);
    if (!items.length || items.some((item) => !item.variant_id || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1)) {
      setError('Your bag has an item that needs attention. Return to your bag and check the selected options.'); return;
    }
    if (items.some((item) => item.is_demo === true || String(item.variant_id).startsWith('demo-') || String(item.product_id).startsWith('demo-'))) {
      setError('Your bag contains development sample products. They cannot be submitted as real orders. Remove them and add products from the connected live catalogue when it is available.'); return;
    }
    if (customerErrors.length || addressErrors.length) { setError('Review the customer information and delivery address before placing the order.'); return; }
    if (!selectedDelivery) { setError('Delivery options have not been confirmed for this destination, so the order cannot be submitted yet.'); return; }
    if (!paymentMethod) { setError('Choose a payment method before placing the order.'); return; }
    if (paymentMethod === 'mpesa' && validateKenyanPhone(selectedPaymentPhone)) { setError('Enter a valid Kenyan M-PESA phone number before placing the order.'); return; }

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      const payload = {
        delivery_address_id: savedAddressId || undefined,
        delivery_address: {
          recipient_name: address.recipient_name.trim(), phone: address.phone.trim(), county: address.county,
          town: address.town.trim(), area: address.area.trim(), address_details: address.address_details.trim(),
          delivery_instructions: address.delivery_instructions.trim(),
        },
        delivery_zone_id: deliveryZoneId,
        payment_method: paymentMethod,
        payment_phone: paymentMethod === 'mpesa' ? selectedPaymentPhone.trim() : undefined,
      };
      const order = await checkoutService.createOrder(payload);
      orderPlaced();
      navigate(paymentMethod === 'mpesa' ? `/payment/${encodeURIComponent(order.order_number)}` : `/order-confirmation/${encodeURIComponent(order.order_number)}`, { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'The order could not be submitted. Your bag is still available.');
    } finally { submitLock.current = false; setIsSubmitting(false); }
  };

  return <section className="checkout-step">
    <div className="checkout-step__section-heading"><h2>Review before placing your order</h2><p>Check the details below. The server will recheck prices, delivery charges and stock.</p></div>
    {!isCheckoutApiConfigured && <CheckoutNotice>Checkout is in setup mode. No order or payment can be submitted until secure checkout services are connected.</CheckoutNotice>}
    {error && <CheckoutNotice tone="error">{error}</CheckoutNotice>}
    <div className="checkout-review-section"><div className="checkout-review-section__heading"><UserRound size={17} /><h3>Customer information</h3><Link to="/checkout/information">Edit</Link></div><p>{customer.first_name} {customer.last_name}</p><p>{customer.email} · {customer.phone}</p></div>
    <div className="checkout-review-section"><div className="checkout-review-section__heading"><MapPin size={17} /><h3>Delivery</h3><Link to="/checkout/delivery">Edit</Link></div><p>{address.recipient_name} · {address.phone}</p><p>{[address.address_details, address.area, address.town, address.county].filter(Boolean).join(', ')}</p>{address.delivery_instructions && <p>Instructions: {address.delivery_instructions}</p>}<p>{selectedDelivery ? `${selectedDelivery.delivery_method ?? selectedDelivery.method ?? selectedDelivery.name} · ${selectedDelivery.estimated_days ? `${selectedDelivery.estimated_days} estimated day(s)` : 'timing not supplied'}` : 'Delivery method and charge pending destination service confirmation.'}</p></div>
    <div className="checkout-review-section"><div className="checkout-review-section__heading"><Package size={17} /><h3>Payment preference</h3><Link to="/checkout/payment">Edit</Link></div><p>{paymentLabel(paymentMethod)}{paymentMethod === 'mpesa' ? ` · ${selectedPaymentPhone}` : ''}</p><p>Payment is not initiated until a payment provider is connected.</p></div>
    <div className="checkout-review-items"><h3>Pieces in your bag <span>{items.length}</span></h3>{items.map((item) => <div className="checkout-review-item" key={item.cart_item_id}><img src={item.image} alt="" /><span><strong>{item.name}</strong><small>{[item.color, item.size].filter(Boolean).join(' · ')} · Qty {item.quantity}</small></span><strong>{currency.format(item.line_total != null ? Number(item.line_total) : Number(item.unit_price) * Number(item.quantity))}</strong></div>)}</div>
    {summaryError && <CheckoutNotice tone="error">{summaryError}</CheckoutNotice>}
    {serverSummary && <div className="checkout-review-section"><p>Subtotal <strong>{currency.format(Number(serverSummary.subtotal))}</strong></p><p>Delivery fee <strong>{currency.format(Number(serverSummary.delivery_fee))}</strong></p><p>Order total <strong>{currency.format(Number(serverSummary.total_amount))}</strong></p></div>}
      <div className="checkout-step__actions"><Link className="checkout-text-link" to="/checkout/payment"><ArrowLeft size={14} /> Back to payment</Link><Button type="button" onClick={submitOrder} disabled={isSubmitting || !items.length}>{isSubmitting ? <><Spinner size="sm" label="Creating order" /> Creating order…</> : <>Place order <ArrowRight size={16} aria-hidden="true" /></>}</Button></div>
  </section>;
}
