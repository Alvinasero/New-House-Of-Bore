import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, labelledBy }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="modal" aria-labelledby={labelledBy} onClose={onClose} onClick={(event) => {
      if (event.target === dialogRef.current) onClose?.();
    }}>
      <div className="modal__header">
        <h2 className="type-subheading" id={labelledBy}>{title}</h2>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
      </div>
      <div className="modal__content">{children}</div>
    </dialog>
  );
}
