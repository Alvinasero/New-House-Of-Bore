import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormLabel, Input } from '../common/FormField.jsx';

export default function PasswordField({ id, label = 'Password', value, onChange, autoComplete, required = true, error, hint }) {
  const [visible, setVisible] = useState(false);
  return <div className="auth-field">
    <FormLabel htmlFor={id} required={required} hint={hint}>{label}</FormLabel>
    <div className="auth-password-control">
      <Input id={id} name={id} type={visible ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required={required} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} />
      <button className="auth-password-toggle" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
    </div>
    {hint && <span className="auth-field__hint" id={`${id}-hint`}>{hint}</span>}
    {error && <span className="auth-field__error" id={`${id}-error`} role="alert">{error}</span>}
  </div>;
}
