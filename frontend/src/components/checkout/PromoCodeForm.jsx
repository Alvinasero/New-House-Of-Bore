import React, { useState } from 'react';
import { Check, Tag, X } from 'lucide-react';
import Button from '../common/Button.jsx';
import CheckoutNotice from './CheckoutNotice.jsx';
import Spinner from '../common/Spinner.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useCheckout } from '../../context/CheckoutContext.jsx';
import { checkoutService } from '../../services/checkoutService.js';

export default function PromoCodeForm() {
  const { items, subtotal } = useCart();
  const { promotion, updatePromotion } = useCheckout();
  const [code, setCode] = useState(promotion.code || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const apply = async (event) => {
    event.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) { setError('Enter a promo code first.'); return; }
    setLoading(true); setError(''); setSuccess('');
    updatePromotion({ code: cleanCode, status: 'checking', discountAmount: 0, message: '' });
    try {
      const result = await checkoutService.validatePromotion({ code: cleanCode, items: items.map((item) => ({ variant_id: item.variant_id, quantity: item.quantity })), subtotal });
      const promotionResult = result?.promotion ?? result;
      if (!(promotionResult?.valid === true || promotionResult?.is_valid === true)) throw new Error(promotionResult?.message || 'This promo code could not be validated.');
      const amount = Number(promotionResult.discount_amount ?? promotionResult.discountAmount ?? 0);
      if (!Number.isFinite(amount) || amount < 0) throw new Error('The promotion service returned an invalid discount.');
      const acceptedAmount = Math.min(subtotal, amount);
      updatePromotion({ code: cleanCode, status: 'applied', discountAmount: acceptedAmount, message: promotionResult.message || 'Promotion validated by checkout services.' });
      setSuccess(promotionResult.message || 'Promo code validated.');
    } catch (requestError) {
      updatePromotion({ code: cleanCode, status: 'invalid', discountAmount: 0, message: requestError.message || 'We could not validate that promo code.' });
      setError(requestError.message || 'We could not validate that promo code.');
    } finally { setLoading(false); }
  };

  const remove = () => { setCode(''); setError(''); setSuccess(''); updatePromotion({ code: '', status: 'idle', discountAmount: 0, message: '' }); };
  return <section className="checkout-promo" aria-labelledby="checkout-promo-title">
    <h2 id="checkout-promo-title"><Tag size={16} aria-hidden="true" /> Promo code</h2>
    {promotion.status === 'applied' ? <div className="checkout-promo__applied"><p><Check size={15} aria-hidden="true" /> <strong>{promotion.code}</strong> validated by customer services.</p><button type="button" onClick={remove}><X size={14} /> Remove</button></div> : <form onSubmit={apply} className="checkout-promo__form">
      <label className="sr-only" htmlFor="checkout-promo-code">Promo code</label><input id="checkout-promo-code" value={code} onChange={(event) => { setCode(event.target.value); setError(''); setSuccess(''); }} autoComplete="off" placeholder="Enter code" />
      <Button type="submit" variant="outline" disabled={loading}>{loading ? <><Spinner size="sm" label="Checking promo code" /> Checking</> : 'Apply'}</Button>
    </form>}
    {error && <CheckoutNotice tone="error">{error}</CheckoutNotice>}
    {success && <CheckoutNotice tone="success">{success}</CheckoutNotice>}
    {promotion.status === 'pending' && <CheckoutNotice>{promotion.message}</CheckoutNotice>}
    {promotion.status === 'invalid' && !error && <CheckoutNotice tone="error">{promotion.message}</CheckoutNotice>}
  </section>;
}
