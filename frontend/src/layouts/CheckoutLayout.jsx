import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Container from '../components/common/Container.jsx';
import CheckoutProgress from '../components/checkout/CheckoutProgress.jsx';
import OrderSummary from '../components/checkout/OrderSummary.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useCheckout } from '../context/CheckoutContext.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';

const titles = { information: 'Your information', delivery: 'Delivery details', payment: 'Payment method', review: 'Review your order' };

export default function CheckoutLayout() {
  const { items } = useCart();
  const { completedStages, promotion, deliverySelectionId, deliveryOptions = [], deliveryZone } = useCheckout();
  const { pathname } = useLocation();
  const currentStage = pathname.split('/').filter(Boolean).at(-1) || 'information';
  const title = titles[currentStage] || 'Checkout';
  const deliveryOption = deliveryOptions.find((option) => String(option.delivery_zone_id ?? option.id ?? option.delivery_method) === String(deliverySelectionId)) ?? null;
  if (!items.length) return <Navigate to="/cart" replace state={{ notice: 'Add a piece to your bag to begin checkout.' }} />;

  return <div className="checkout-page"><Container size="wide">
    <div className="checkout-topbar"><Link className="checkout-wordmark" to="/" aria-label="House of Bore home"><BrandLogo variant="dark" /></Link><span>Secure checkout</span></div>
    <CheckoutProgress active={currentStage} completed={completedStages} />
    <div className="checkout-columns">
      <main className="checkout-main"><div className="checkout-stage-heading"><p className="eyebrow">CHECKOUT · {currentStage.toUpperCase()}</p><h1>{title}</h1></div><Outlet /></main>
      <OrderSummary promotion={promotion} deliveryOption={deliveryOption} taxAmount={Number(deliveryOption?.tax_amount ?? deliveryZone?.tax_amount ?? 0)} />
    </div>
    <Link className="checkout-back-to-bag" to="/cart"><ArrowLeft size={14} aria-hidden="true" /> Return to your bag</Link>
  </Container></div>;
}
