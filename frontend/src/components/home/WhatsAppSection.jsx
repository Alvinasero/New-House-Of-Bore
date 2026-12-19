import React from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import storeSettings from '../../config/storeSettings.js';

export default function WhatsAppSection() {
  const number = storeSettings.whatsappNumber?.replace(/\D/g, '');
  const message = encodeURIComponent('Hello House of Bore, I have a question about the collection.');

  return (
    <section className="whatsapp-section" aria-labelledby="whatsapp-title">
      <div className="whatsapp-section__icon"><MessageCircle size={23} strokeWidth={1.4} aria-hidden="true" /></div>
      <div className="whatsapp-section__copy"><p className="eyebrow">A PERSONAL TOUCH</p><h2 id="whatsapp-title">Need a little help?</h2><p>Have a question about a collection or product? Get in touch with our team.</p></div>
      {number ? <a className="button button--outline" href={`https://wa.me/${number}?text=${message}`} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowUpRight size={16} /></a> : <div className="whatsapp-section__pending" aria-label="WhatsApp contact details pending approval">WhatsApp contact details will appear here once approved.</div>}
      <Link className="whatsapp-section__contact" to="/contact">Contact us <ArrowUpRight size={14} /></Link>
    </section>
  );
}
