import React from 'react';
export default function Badge({ tone = 'neutral', dot = false, children, className = '' }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function StatusIndicator({ tone = 'success', children }) {
  return <span className={`status-indicator status-indicator--${tone}`}><span className="status-indicator__dot" />{children}</span>;
}
