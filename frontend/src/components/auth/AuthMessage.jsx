import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const icons = { error: AlertCircle, success: CheckCircle2, info: Info };

export default function AuthMessage({ tone = 'error', children }) {
  if (!children) return null;
  const Icon = icons[tone] ?? Info;
  return <p className={`auth-message auth-message--${tone}`} role={tone === 'error' ? 'alert' : 'status'}><Icon size={17} aria-hidden="true" /><span>{children}</span></p>;
}
