import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import ProductFilters from './ProductFilters.jsx';

export default function FilterDrawer({ open, onClose, onApply, onClearDraft, selectedCount = 0, ...filterProps }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog ref={dialogRef} className="filter-drawer" aria-label="Product filters" onClose={onClose} onCancel={onClose} onClick={(event) => {
    if (event.target === dialogRef.current) onClose();
  }}>
    <div className="filter-drawer__panel">
      <div className="filter-drawer__top"><span>Refine your edit</span><button type="button" className="icon-link" onClick={onClose} aria-label="Close filters without applying"><X size={21} /></button></div>
      <ProductFilters {...filterProps} selectedCount={selectedCount} idPrefix="drawer" hideClear />
      <div className="filter-drawer__actions"><button type="button" className="active-filters__clear" onClick={onClearDraft}>Clear all</button><button className="button button--primary filter-drawer__apply" type="button" onClick={onApply}>Apply filters · {filterProps.resultCount} results</button></div>
    </div>
  </dialog>;
}
