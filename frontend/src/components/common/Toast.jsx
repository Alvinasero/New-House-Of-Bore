import React from 'react';
import { Check, Info, X } from 'lucide-react';

const icons = { success: Check, info: Info };

export default function Toast({ tone = 'success', title, children, onDismiss }) {
  const Icon = icons[tone] || Info;
  return (
    <div className={`toast toast--${tone}`} role="status" aria-live="polite">
      <span className="toast__icon"><Icon size={16} aria-hidden="true" /></span>
      <span className="toast__body"><strong>{title}</strong>{children && <span>{children}</span>}</span>
      {onDismiss && <button className="icon-button toast__close" type="button" onClick={onDismiss} aria-label="Dismiss notification"><X size={16} /></button>}
    </div>
  );
}
