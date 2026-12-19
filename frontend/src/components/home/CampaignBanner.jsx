import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import homepageContent from '../../data/homepage.js';

export default function CampaignBanner() {
  const { campaign } = homepageContent;
  return (
    <section className="campaign-banner" aria-labelledby="campaign-title">
      <img src={campaign.image} alt={campaign.alt} loading="lazy" />
      <div className="campaign-banner__copy">
        <p className="eyebrow">{campaign.eyebrow}</p>
        <h2 id="campaign-title">{campaign.title}</h2>
        <p>{campaign.description}</p>
        <Link className="button button--primary" to="/shop">Explore the edit <ArrowUpRight size={16} /></Link>
      </div>
      <span className="campaign-banner__caption">A FLEXIBLE CAMPAIGN SPACE · HOUSE OF BORE</span>
    </section>
  );
}
