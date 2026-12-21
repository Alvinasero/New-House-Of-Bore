import React from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import Button from '../common/Button.jsx';

const currency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CartSummary({ subtotal, items = [], checkoutHref = '/checkout', drawer = false, onCheckout }) {
  const navigate = useNavigate();
  const discount = items.reduce((sum, item) => sum + Math.max(0, (Number(item.original_price) || 0) - Number(item.unit_price)) * Number(item.quantity), 0);
  return <section className={`cart-summary${drawer ? ' cart-summary--drawer' : ''}`} aria-labelledby="cart-summary-title">
    <h2 id="cart-summary-title">Order summary</h2>
    <div className="cart-summary__line"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>
    {discount > 0 && <div className="cart-summary__line cart-summary__discount"><span>Price reductions included</span><strong>−{currency.format(discount)}</strong></div>}
    <div className="cart-summary__line"><span>Estimated delivery</span><span className="cart-summary__pending">Calculated at checkout</span></div>
    <p className="cart-summary__note">Delivery is not included. Final charges depend on your delivery location.</p>
    <div className="cart-summary__total"><span>Cart subtotal</span><strong>{currency.format(subtotal)}</strong></div>
    <Button className="cart-summary__checkout" onClick={() => { onCheckout?.(); navigate(checkoutHref); }}>Proceed to checkout <ArrowRight size={16} aria-hidden="true" /></Button>
    <Link className="cart-summary__continue" to="/shop">Continue shopping</Link>
    <p className="cart-summary__secure"><LockKeyhole size={14} aria-hidden="true" /> Secure payment integration is being prepared.</p>
  </section>;
}
