import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../common/Container.jsx';
import storeSettings from '../../config/storeSettings.js';
import FooterColumn from './FooterColumn.jsx';
import SocialLinks from './SocialLinks.jsx';
import BrandLogo from '../common/BrandLogo.jsx';

const shopLinks = [
  { label: 'Shop all', to: '/shop' }, { label: 'Men', to: '/categories/men' },
  { label: 'Women', to: '/categories/women' }, { label: 'Accessories', to: '/categories/accessories' },
];
const supportLinks = [
  { label: 'Contact us', to: '/contact' }, { label: 'Delivery information', to: '/delivery' },
  { label: 'Returns and exchanges', to: '/returns' },
];

export default function StoreFooter() {
  const year = new Date().getFullYear();
  const hasContact = storeSettings.email || storeSettings.phone || storeSettings.whatsappNumber;

  return (
    <footer className="store-footer">
      <Container size="wide">
        <div className="store-footer__main">
          <section className="footer-brand">
            <Link className="store-wordmark store-wordmark--footer" to="/" aria-label="House of Bore home"><BrandLogo /></Link>
            <p>{storeSettings.description}</p>
            <SocialLinks links={storeSettings.socialLinks} />
          </section>
          <FooterColumn title="Shop" links={shopLinks} />
          <FooterColumn title="Customer care" links={supportLinks} />
          <section className="footer-column footer-contact" aria-label="Contact">
            <h2>Contact</h2>
            {hasContact ? <ul>
              {storeSettings.email && <li><a href={`mailto:${storeSettings.email}`}>{storeSettings.email}</a></li>}
              {storeSettings.phone && <li><a href={`tel:${storeSettings.phone}`}>{storeSettings.phone}</a></li>}
              {storeSettings.whatsappNumber && <li><a href={`https://wa.me/${storeSettings.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></li>}
            </ul> : <p className="footer-contact__pending">Store contact details will appear here.</p>}
          </section>
        </div>
        <div className="store-footer__bottom"><span>© {year} HOUSE OF BORE</span><span>MADE TO BE WORN, EVERY DAY.</span><Link to="/">Back to the beginning ↑</Link></div>
      </Container>
    </footer>
  );
}
