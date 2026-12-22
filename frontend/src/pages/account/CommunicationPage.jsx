import React, { useEffect, useState } from 'react';
import { authService } from '../../services/authService.js';

const labels = { email: 'Email updates', sms: 'SMS updates', whatsapp: 'WhatsApp updates' };
export default function CommunicationPage() {
  const [preferences, setPreferences] = useState(null); const [history, setHistory] = useState([]); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; Promise.all([authService.getNotificationPreferences(), authService.getNotifications()]).then(([p, h]) => { if (active) { setPreferences(p); setHistory(h); } }).catch(error => { if (active) setMessage(error.message); }); return () => { active = false; }; }, []);
  const update = async (key, value) => { const next = { ...preferences, [key]: value }; setBusy(true); setMessage(''); try { setPreferences(await authService.updateNotificationPreferences(next)); setMessage('Your communication preferences were saved.'); } catch (error) { setMessage(error.message); } finally { setBusy(false); } };
  return <section className="account-subpage"><header className="account-section-heading"><p className="eyebrow">YOUR ACCOUNT</p><h2 className="type-subheading">Communication</h2><p>Manage the channels used for account and order updates. SMS and WhatsApp require your explicit consent.</p></header>
    {message && <p className="account-form-note" role="status">{message}</p>}
    {!preferences ? <p className="account-form-note">Loading communication settings…</p> : <div className="account-panel">{Object.entries(labels).map(([key, label]) => <label key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--color-border)' }}><span>{label}</span><input aria-label={label} type="checkbox" checked={Boolean(preferences[key])} disabled={busy} onChange={e => update(key, e.target.checked)} /></label>)}</div>}
    <h3 className="type-subheading" style={{ marginTop: 30 }}>Recent notifications</h3>{history.length ? <ul className="account-order-list">{history.map((n, i) => <li key={`${n.createdAt}-${i}`}><span><strong>{String(n.eventType).replaceAll('_', ' ')}</strong><small>{n.channel} · {n.status}</small></span><time>{new Date(n.createdAt).toLocaleString()}</time></li>)}</ul> : <p className="account-form-note">No notification history is available yet.</p>}
  </section>;
}
