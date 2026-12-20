import React, { useEffect, useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useBodyScrollLock from '../../hooks/useBodyScrollLock.js';

export default function AuthRequiredModal({ open, destination, onClose }) {
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  useBodyScrollLock(open);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const continueTo = (path) => { onClose(); navigate(path, { state: { from: destination } }); };
  return <dialog ref={dialogRef} className="auth-required" aria-labelledby="auth-required-title" onClose={onClose} onCancel={onClose} onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}>
    <button className="auth-required__close" type="button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
    <p className="eyebrow">HOUSE OF BORE</p>
    <h2 id="auth-required-title">Welcome to HOUSE OF BORE</h2>
    <p className="auth-required__copy">Create an account or sign in to continue exploring our collections and shopping experience.</p>
    <div className="auth-required__actions">
      <button className="button button--primary" type="button" onClick={() => continueTo('/register')}>Create account <ArrowRight size={16} /></button>
      <button className="button button--outline" type="button" onClick={() => continueTo('/login')}>Sign in <ArrowRight size={16} /></button>
    </div>
  </dialog>;
}
