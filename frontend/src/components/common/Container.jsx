import React from 'react';
export default function Container({ as: Element = 'div', size = 'default', className = '', children, ...props }) {
  return <Element className={`container container--${size} ${className}`.trim()} {...props}>{children}</Element>;
}
