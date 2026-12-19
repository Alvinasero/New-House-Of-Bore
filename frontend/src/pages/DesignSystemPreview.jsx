import React, { useState } from 'react';
import { ArrowDownRight, ArrowRight, Check, ChevronDown, Heart, Menu, ShoppingBag, Sparkles } from 'lucide-react';
import Badge, { StatusIndicator } from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import Container from '../components/common/Container.jsx';
import Divider from '../components/common/Divider.jsx';
import { FormLabel, Input, Select, Textarea } from '../components/common/FormField.jsx';
import Modal from '../components/common/Modal.jsx';
import SectionHeading from '../components/common/SectionHeading.jsx';
import Spinner from '../components/common/Spinner.jsx';
import Toast from '../components/common/Toast.jsx';

const swatches = [
  { name: 'Warm cream', token: '--color-canvas', value: '#F6F3E8' },
  { name: 'Limestone', token: '--color-surface', value: '#EAE6D8' },
  { name: 'Forest', token: '--color-forest', value: '#10271D' },
  { name: 'Stone', token: '--color-muted', value: '#686A60' },
  { name: 'Safari gold', token: '--color-gold', value: '#DFA934' },
  { name: 'Deep gold', token: '--color-gold-dark', value: '#9A711E' },
];

export default function DesignSystemPreview() {
  const [modalOpen, setModalOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(true);

  return (
    <div className="preview-shell">
      <header className="site-header">
        <Container className="site-header__inner">
          <button className="icon-button mobile-menu" aria-label="Open menu" type="button"><Menu size={20} /></button>
          <a className="wordmark" href="#top" aria-label="House of Bore design system home">
            <span className="wordmark__mark">H<span>·</span>B</span>
            <span className="wordmark__name">HOUSE OF BORE</span>
          </a>
          <nav className="site-nav" aria-label="Preview sections">
            <a href="#palette">Palette</a><a href="#type">Typography</a><a href="#components">Components</a>
          </nav>
          <div className="site-header__right">
            <Badge tone="olive">FOUNDATION / 01</Badge>
            <button className="icon-button bag-button" type="button" aria-label="Preview shopping bag"><ShoppingBag size={19} /></button>
          </div>
        </Container>
      </header>

      <main id="top">
        <section className="hero">
          <Container className="hero__grid">
            <div className="hero__copy">
              <p className="eyebrow"><span className="eyebrow__line" /> A considered beginning <span>—</span> NAIROBI, KENYA</p>
              <h1 className="type-display">Made for the<br /><em>way you move.</em></h1>
              <p className="hero__description">A design language shaped by quiet confidence, tactile warmth, and the everyday ritual of getting dressed.</p>
              <div className="hero__actions">
                <Button>Explore the system <ArrowRight size={16} /></Button>
                <Button variant="text">Our point of view <ArrowDownRight size={16} /></Button>
              </div>
              <div className="hero__note"><Sparkles size={14} /><span>DESIGN SYSTEM PREVIEW</span><span className="hero__note-rule" /><span>01 — 05</span></div>
            </div>
            <div className="hero-art" aria-label="Editorial abstract fabric and stone composition" role="img">
              <div className="hero-art__sun" />
              <div className="hero-art__fabric" />
              <div className="hero-art__stone" />
              <div className="hero-art__caption"><span>FIG. 01</span><span>FORM / TEXTURE / LIGHT</span></div>
              <div className="hero-art__vertical">A STUDY IN RESTRAINT</div>
            </div>
          </Container>
        </section>

        <section className="intro-band">
          <Container className="intro-band__inner">
            <span className="intro-band__index">01 / FOUNDATION</span>
            <p>Every detail has a place.<br /><em>Every piece has a purpose.</em></p>
            <span className="intro-band__symbol">H—B</span>
          </Container>
        </section>

        <section className="showcase-section" id="palette">
          <Container>
            <SectionHeading eyebrow="01 — Colour" title="A palette with a point of view." description="Warm cream grounds the experience, while forest green and safari gold bring depth and character." action={<span className="section-count">06 / TOKENS</span>} />
            <div className="swatch-grid">
              {swatches.map((swatch, index) => <article className={`swatch-card ${index < 2 ? 'swatch-card--light' : ''}`} key={swatch.name}>
                <div className="swatch-card__colour" style={{ backgroundColor: `var(${swatch.token})` }}><span>{String(index + 1).padStart(2, '0')}</span></div>
                <div className="swatch-card__meta"><strong>{swatch.name}</strong><span>{swatch.value}</span></div>
              </article>)}
            </div>
            <div className="palette-note"><span className="palette-note__marker"><Check size={13} /></span><p>Colour is carried by the system tokens, so the storefront stays consistent as it grows.</p><code>src/styles/variables.css</code></div>
          </Container>
        </section>

        <section className="type-section-wrap" id="type">
          <Container className="type-showcase">
            <div className="type-showcase__intro"><p className="eyebrow">02 — Typography</p><h2 className="type-section">Words with room<br />to breathe.</h2><p>Editorial serif meets a clear, modern sans. A pairing made to balance feeling with function.</p><a href="#components" className="inline-link">See it in use <ArrowRight size={14} /></a></div>
            <div className="type-specimens">
              <div className="type-specimen type-specimen--display"><div className="type-specimen__meta"><span>DISPLAY / 01</span><span>CORMORANT GARAMOND</span></div><p>Quietly<br /><em>distinct.</em></p></div>
              <div className="type-specimen type-specimen--sans"><div className="type-specimen__meta"><span>BODY / 02</span><span>DM SANS</span></div><p>Form follows feeling. Thoughtful essentials, made to move with you.</p></div>
              <div className="type-specimen__scale"><span>PAGE HEADING <strong>Clarity in every detail</strong></span><span>PRODUCT TITLE <strong>The Everyday Shirt</strong></span><span>LABEL <strong>NEW ARRIVALS</strong></span></div>
            </div>
          </Container>
        </section>

        <section className="showcase-section components-section" id="components">
          <Container>
            <SectionHeading eyebrow="03 — The details" title="A useful kind of beautiful." description="Small, reusable building blocks keep every future touchpoint feeling like the same House." />
            <div className="component-grid">
              <article className="component-panel component-panel--buttons"><div className="panel-heading"><span>01</span><h3>Buttons</h3></div><div className="button-stack"><Button>Shop collection <ArrowRight size={15} /></Button><Button variant="secondary">Discover more</Button><Button variant="outline">View details</Button><Button variant="text">Read our story <ArrowRight size={15} /></Button><div className="button-row"><Button size="sm">Small</Button><Button size="lg">A little more room</Button></div></div></article>
              <article className="component-panel"><div className="panel-heading"><span>02</span><h3>Forms</h3></div><div className="form-stack"><div><FormLabel htmlFor="preview-email" required>Email address</FormLabel><Input id="preview-email" type="email" placeholder="you@example.com" /></div><div><FormLabel htmlFor="preview-category" hint="Choose one">Category</FormLabel><Select id="preview-category" defaultValue=""><option value="" disabled>Select a category</option><option>Clothing</option><option>Accessories</option></Select></div><div><FormLabel htmlFor="preview-note">A note</FormLabel><Textarea id="preview-note" rows={2} placeholder="Tell us what you have in mind…" /></div></div></article>
              <article className="component-panel"><div className="panel-heading"><span>03</span><h3>Signals</h3></div><div className="signal-stack"><div className="signal-row"><Badge tone="olive">Just in</Badge><Badge tone="clay">Limited</Badge><Badge>Essential</Badge></div><Divider label="STOCK STATUS" /><StatusIndicator>In stock</StatusIndicator><StatusIndicator tone="warning">Low stock</StatusIndicator><StatusIndicator tone="muted">Coming soon</StatusIndicator><div className="signal-row signal-row--bottom"><Spinner size="sm" label="Loading products" /><span>Loading your edit…</span></div></div></article>
              <article className="component-panel component-panel--card"><div className="panel-heading"><span>04</span><h3>Product card</h3></div><div className="product-card"><div className="product-card__image"><div className="product-card__shape" /><Badge className="product-card__badge" tone="neutral">NEW SEASON</Badge><button type="button" className="product-card__favorite" aria-label="Add The Form Tote to favourites"><Heart size={17} /></button><span className="product-card__image-caption">STUDY 04 / OBJECTS</span></div><div className="product-card__info"><div><p className="product-card__category">ACCESSORIES</p><h4>The Form Tote</h4></div><span className="product-card__price">KES 4,800</span></div><p className="product-card__detail">Structured canvas · Natural</p></div></article>
              <article className="component-panel component-panel--feedback"><div className="panel-heading"><span>05</span><h3>Feedback &amp; overlays</h3></div><div className="feedback-stack">{toastVisible ? <Toast title="Saved to your edit" onDismiss={() => setToastVisible(false)}>The Form Tote is on your list.</Toast> : <Button variant="outline" size="sm" onClick={() => setToastVisible(true)}>Show toast again</Button>}<Button variant="outline" onClick={() => setModalOpen(true)}>Open modal foundation <ArrowRight size={15} /></Button><div className="divider-demo"><Divider /><span>Quiet separators</span><Divider /></div></div></article>
            </div>
          </Container>
        </section>

        <section className="spacing-section">
          <Container className="spacing-section__inner"><div><p className="eyebrow">04 — Space</p><h2 className="type-section">Breathing room<br /><em>is part of the design.</em></h2></div><div className="spacing-demo"><p>Spacing scale / 4px base</p><div className="spacing-bars"><span style={{ '--bar': 'var(--space-2)' }}>08</span><span style={{ '--bar': 'var(--space-4)' }}>16</span><span style={{ '--bar': 'var(--space-6)' }}>24</span><span style={{ '--bar': 'var(--space-8)' }}>32</span><span style={{ '--bar': 'var(--space-12)' }}>48</span><span style={{ '--bar': 'var(--space-16)' }}>64</span></div><div className="spacing-demo__foot"><span>MICRO DETAILS</span><ChevronDown size={14} /><span>EDITORIAL RHYTHM</span></div></div></Container>
        </section>

        <section className="closing-section"><Container className="closing-section__inner"><span className="closing-section__mark">H·B</span><div><p className="eyebrow">A foundation for what comes next</p><h2 className="type-section">The beginning<br /><em>of something considered.</em></h2></div><Button variant="outline">Back to the top <ArrowRight size={15} /></Button></Container></section>
      </main>

      <footer className="site-footer"><Container className="site-footer__inner"><span>HOUSE OF BORE</span><span>DESIGN SYSTEM / 01</span><span>NAIROBI · KENYA</span></Container></footer>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="A considered pause" labelledBy="preview-modal-title"><p className="body-copy">This is the accessible modal foundation, ready for future moments that deserve a little more attention.</p><div className="modal__actions"><Button onClick={() => setModalOpen(false)}>Understood</Button></div></Modal>
    </div>
  );
}
