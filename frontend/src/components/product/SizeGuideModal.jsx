import React from 'react';
import Modal from '../common/Modal.jsx';

export default function SizeGuideModal({ open, onClose, sizes, isFootwear = false }) {
  return (
    <Modal open={open} onClose={onClose} title="Size guide" labelledBy="size-guide-modal-title">
      <div className="size-guide-content">
        <p>{isFootwear ? 'Available footwear size references for this demonstration item.' : 'Available size references for this demonstration item.'}</p>
        <div className="size-guide-list">{sizes.map((size) => <span key={size}>{size}</span>)}</div>
        <p className="size-guide-note">Exact garment and foot measurements have not been supplied. Please use this guide as a size list only.</p>
      </div>
    </Modal>
  );
}
