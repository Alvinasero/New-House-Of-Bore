import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Headphones, PackageCheck, RefreshCw } from 'lucide-react';
import Container from '../components/common/Container.jsx';
import CartItem from '../components/cart/CartItem.jsx';
import CartSummary from '../components/cart/CartSummary.jsx';
import EmptyCart from '../components/cart/EmptyCart.jsx';
import { useCart } from '../context/CartContext.jsx';

const assurances = [
  { Icon: BadgeCheck, title: 'Considered service', text: 'Our team is here to help with your order.' },
  { Icon: PackageCheck, title: 'Delivery information', text: 'Delivery options are confirmed by location.' },
  { Icon: RefreshCw, title: 'Returns and exchanges', text: 'Ask customer care for current guidance.' },
  { Icon: Headphones, title: 'Personal support', text: 'Contact us before or after placing an order.' },
];

export default function CartPage() {
  const { items, itemCount, subtotal, setItemQuantity, removeItem, isLoading, cartError } = useCart();
  const [message, setMessage] = useState('');
  const updateQuantity = async (id, quantity) => {
    try { const result = await setItemQuantity(id, quantity); setMessage(result.ok ? 'Bag quantity updated.' : `The requested quantity exceeds the ${result.available} piece${result.available === 1 ? '' : 's'} in the last availability response.`); }
    catch (error) { setMessage(error.message || 'We could not update that quantity.'); }
  };
  const handleRemove = async (id) => { try { await removeItem(id); setMessage('Item removed from your bag.'); } catch (error) { setMessage(error.message || 'We could not remove that item.'); } };

  return <div className={`cart-page${items.length ? '' : ' cart-page--empty'}`}><Container size="wide">
    {!items.length && isLoading ? <p className="cart-feedback" role="status">Loading your bag…</p> : !items.length ? <>{cartError && <p className="cart-feedback" role="alert">{cartError}</p>}<EmptyCart page /></> : <>
      <nav className="cart-breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Your bag</span></nav>
      <header className="cart-page__header">
        <div><p className="eyebrow">YOUR SELECTION</p><h1 className="type-page">Your Bag</h1><p>A considered selection, ready when you are.</p></div>
        <div className="cart-progress" aria-label="Shopping stage: bag"><span className="is-current">01 <i>Bag</i></span><b></b><span>02 <i>Details</i></span><b></b><span>03 <i>Complete</i></span></div>
      </header>
      <p className="cart-item-count" aria-live="polite">{itemCount} {itemCount === 1 ? 'item' : 'items'} in your bag</p>
      {(message || cartError) && <p className="cart-feedback" role={cartError ? 'alert' : 'status'}>{message || cartError}</p>}
      {isLoading && <p className="cart-feedback" role="status">Refreshing your bag…</p>}
      <div className="cart-content">
        <section className="cart-items" aria-label="Items in your bag">
          <div className="cart-items__heading"><span>Piece</span><span>Quantity</span><span>Subtotal</span></div>
          {items.map((item) => <CartItem key={item.cart_item_id} item={item} onQuantityChange={updateQuantity} onRemove={handleRemove} />)}
          <p className="cart-inventory-note">{items.some((item) => item.is_demo) ? 'Demonstration inventory is not live and cannot be submitted as an order.' : 'Prices and current availability are provided by the server. Stock is not reserved and may change before checkout.'}</p>
          <Link className="cart-continue-inline" to="/shop"><span aria-hidden="true">←</span> Continue shopping</Link>
        </section>
        <CartSummary subtotal={subtotal} items={items} />
      </div>
      <section className="cart-assurances" aria-label="Shopping information">{assurances.map(({ Icon, title, text }) => <article key={title}><Icon size={18} strokeWidth={1.5} aria-hidden="true" /><div><h2>{title}</h2><p>{text}</p></div></article>)}</section>
      <p className="cart-page__help">Need a hand? <Link to="/contact">Speak with our customer care team <ArrowRight size={13} aria-hidden="true" /></Link></p>
    </>}
  </Container></div>;
}
