import React from 'react';
import { ShoppingBag } from 'lucide-react';
import Button from '../common/Button.jsx';

export default function AddToBagButton({ onClick, disabled, isAdding = false, className = '' }) {
  return <Button variant="primary" className={`product-add-button ${className}`.trim()} onClick={onClick} disabled={disabled || isAdding}>
    <ShoppingBag size={17} aria-hidden="true" />{isAdding ? 'Adding...' : 'Add to bag'}
  </Button>;
}
