import React from 'react';
export default function Spinner({ label = 'Loading', size = 'md' }) {
  return <span className={`spinner spinner--${size}`} role="status"><span className="sr-only">{label}</span></span>;
}
