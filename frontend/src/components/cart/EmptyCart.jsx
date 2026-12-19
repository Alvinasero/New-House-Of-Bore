import React from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyCart({ page = false }) {
  const Heading = page ? 'h1' : 'h2';
  return <section className="empty-cart" aria-labelledby="empty-cart-title">
    <span className="empty-cart__icon"><ShoppingBag size={31} strokeWidth={1.2} aria-hidden="true" /></span>
    <Heading className="empty-cart__title" id="empty-cart-title">Your Bag Is Empty</Heading>
    <p>It looks like you haven’t found your next<br className="empty-cart__mobile-break" /> favourite piece yet.</p>
    <Link className="button button--primary" to="/shop">{page ? 'Start shopping' : 'Continue shopping'} <ArrowRight size={16} aria-hidden="true" /></Link>
    <div className="empty-cart__links"><Link to="/shop?sort=newest">Explore new arrivals</Link><Link to="/shop">Shop all products</Link></div>
  </section>;
}
