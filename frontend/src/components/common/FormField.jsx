import React, { forwardRef } from 'react';

export function FormLabel({ htmlFor, required, children, hint, className = '' }) {
  return (
    <label className={`form-label ${className}`.trim()} htmlFor={htmlFor}>
      <span>{children}{required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
      {hint && <span className="form-hint">{hint}</span>}
    </label>
  );
}

export const Input = forwardRef(function Input({ className = '', ...props }, ref) {
  return <input ref={ref} className={`form-control ${className}`.trim()} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className = '', rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`form-control form-control--textarea ${className}`.trim()} {...props} />;
});

export const Select = forwardRef(function Select({ className = '', children, ...props }, ref) {
  return <select ref={ref} className={`form-control form-control--select ${className}`.trim()} {...props}>{children}</select>;
});
