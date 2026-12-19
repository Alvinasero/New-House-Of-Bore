import React from 'react';
export default function Divider({ label, className = '' }) {
  return label
    ? <div className={`divider divider--label ${className}`}><span>{label}</span></div>
    : <hr className={`divider ${className}`} />;
}
