import React from 'react';
import HeroSection from '../components/home/HeroSection.jsx';
import CategorySection from '../components/home/CategorySection.jsx';
import NewArrivals from '../components/home/NewArrivals.jsx';
import FeaturedCollection from '../components/home/FeaturedCollection.jsx';
import GenderCollection from '../components/home/GenderCollection.jsx';
import BrandStory from '../components/home/BrandStory.jsx';
import CampaignBanner from '../components/home/CampaignBanner.jsx';
import WhatsAppSection from '../components/home/WhatsAppSection.jsx';
import homepageContent from '../data/homepage.js';

export default function HomePage() {
  return (
    <div className="home-page">
      <HeroSection />
      <CategorySection />
      <NewArrivals />
      <FeaturedCollection />
      <GenderCollection collection={homepageContent.men} variant="men" />
      <GenderCollection collection={homepageContent.women} variant="women" />
      <BrandStory />
      <CampaignBanner />
      <WhatsAppSection />
    </div>
  );
}
