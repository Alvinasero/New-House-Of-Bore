import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function AnnouncementBar({ message }) {
  const [visible, setVisible] = useState(true);
  if (!visible || !message) return null;

  return (
    <aside className="announcement-bar" aria-label="Store announcement">
      <p>{message}</p>
      <button type="button" className="announcement-bar__dismiss" onClick={() => setVisible(false)} aria-label="Dismiss announcement">
        <X size={14} aria-hidden="true" />
      </button>
    </aside>
  );
}
