import React from 'react';
import { FormLabel, Input, Select, Textarea } from '../common/FormField.jsx';

export default function CheckoutField({ id, label, value, onChange, error, required = false, as = 'input', options = [], ...props }) {
  const Component = as === 'select' ? Select : as === 'textarea' ? Textarea : Input;
  return <div className="checkout-field">
    <FormLabel htmlFor={id} required={required}>{label}</FormLabel>
    {as === 'select' ? <Component id={id} name={props.name ?? id} value={value} onChange={onChange} aria-invalid={Boolean(error)} required={required} {...props}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Component>
      : <Component id={id} name={props.name ?? id} value={value} onChange={onChange} aria-invalid={Boolean(error)} required={required} {...props} />}
    {error && <span className="checkout-field__error" role="alert">{error}</span>}
  </div>;
}
