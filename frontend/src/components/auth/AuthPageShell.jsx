import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo.jsx';

const campaignImage = 'https://images.unsplash.com/photo-1630697550133-94d69d4a7f7a?auto=format&fit=crop&w=1200&q=85';

export default function AuthPageShell({ eyebrow = 'HOUSE OF BORE', title, description, children, variant = '' }) {
  return <section className={`auth-page ${variant}`.trim()}>
    <div className="auth-page__visual">
      <img src={campaignImage} alt="A considered everyday look in soft neutral tones" />
      <div className="auth-page__visual-copy"><span>HOUSE OF BORE</span><p>Considered pieces for everyday living.</p></div>
    </div>
    <div className="auth-page__panel">
      <Link className="auth-wordmark" to="/" aria-label="House of Bore home"><BrandLogo variant="dark" /></Link>
      <div className="auth-page__content">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="auth-page__description">{description}</p>}
        {children}
      </div>
      <Link className="auth-back-link" to="/shop"><ArrowLeft size={14} aria-hidden="true" /> Continue shopping</Link>
    </div>
  </section>;
}
