import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../common/Container.jsx';

export default function BrandStory() {
  return (
    <section className="brand-story" aria-labelledby="brand-story-title">
      <Container className="brand-story__inner" size="wide">
        <div className="brand-story__mark" aria-hidden="true">H<span>·</span>B</div>
        <div className="brand-story__copy">
          <p className="eyebrow">THE HOUSE POINT OF VIEW</p>
          <h2 id="brand-story-title">More than<br /><em>what you wear.</em></h2>
          <p>HOUSE OF BORE is built around the idea of considered everyday living. Discover clothing, footwear and accessories selected to make personal style feel effortless.</p>
          <Link className="home-text-link" to="/about">A little about us <ArrowRight size={15} /></Link>
        </div>
        <div className="brand-story__aside"><span>CONSIDERED LIVING</span><span>PERSONAL STYLE</span><span>EVERYDAY, REFINED</span></div>
      </Container>
    </section>
  );
}
