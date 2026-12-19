import React from 'react';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const steps = [
  { id: 'information', label: 'Information', path: '/checkout/information' },
  { id: 'delivery', label: 'Delivery', path: '/checkout/delivery' },
  { id: 'payment', label: 'Payment', path: '/checkout/payment' },
  { id: 'review', label: 'Review', path: '/checkout/review' },
];

export default function CheckoutProgress({ active, completed = [] }) {
  const activeIndex = steps.findIndex((step) => step.id === active);
  return <nav className="checkout-progress" aria-label="Checkout progress">
    <ol>{steps.map((step, index) => {
      const isComplete = completed.includes(step.id) || index < activeIndex;
      const isActive = step.id === active;
      const content = <><span className="checkout-progress__number">{isComplete ? <Check size={13} aria-hidden="true" /> : `0${index + 1}`}</span><span className="checkout-progress__label">{step.label}</span></>;
      return <li key={step.id} className={`${isActive ? 'is-active' : ''}${isComplete ? ' is-complete' : ''}`} aria-current={isActive ? 'step' : undefined}>
        {isComplete && !isActive ? <Link to={step.path} aria-label={`Return to completed step: ${step.label}`}>{content}</Link> : <span>{content}</span>}
        {index < steps.length - 1 && <i aria-hidden="true" />}
      </li>;
    })}</ol>
  </nav>;
}
