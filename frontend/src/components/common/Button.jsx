import React, { forwardRef } from 'react';

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', type = 'button', children, ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} className={`button button--${variant} button--${size} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
});

export default Button;
