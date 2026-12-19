import React from 'react';
export default function SocialLinks({ links = [] }) {
  if (!links.length) return null;
  return (
    <nav className="social-links" aria-label="Social media">
      {links.filter(({ url }) => url).map(({ label, url }) => <a key={label} href={url} target="_blank" rel="noreferrer">{label}</a>)}
    </nav>
  );
}
