import React from 'react';

export default function BrandLogo({ variant = 'light', className = '' }) {
  const theme = variant === 'dark' ? 'dark' : 'light';
  return <img className={`brand-logo brand-logo--${theme}${className ? ` ${className}` : ''}`} src={`/house-of-bore-logo-${theme}.svg`} alt="" aria-hidden="true" />;
}
