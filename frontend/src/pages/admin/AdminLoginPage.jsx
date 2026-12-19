import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext.jsx';
import Spinner from '../../components/common/Spinner.jsx';

export default function AdminLoginPage() {
  const { isAuthenticated, isLoading, sessionError, login } = useAdmin(); const navigate = useNavigate(); const location = useLocation();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (isAuthenticated) return <Navigate to="/admin/dashboard" replace />;
  const submit = async (event) => { event.preventDefault(); setBusy(true); setError(''); try { await login({ email: email.trim(), password }); setPassword(''); const target = location.state?.from?.pathname; navigate(target?.startsWith('/admin') && target !== '/admin/login' ? target : '/admin/dashboard', { replace: true }); } catch (e) { setError(e.message || 'Administrator sign in could not be completed.'); setPassword(''); } finally { setBusy(false); } };
  return <main className="admin-login-page"><section className="admin-login-card"><div className="admin-login-brand"><img className="admin-brand-mark" src="/house-of-bore-mark.svg" alt="" /><div>HOUSE OF BORE<small>ADMINISTRATION</small></div></div><div className="admin-login-icon"><ShieldCheck size={22} /></div><p className="eyebrow">SECURE ADMIN ACCESS</p><h1>Administrator sign in</h1><p className="admin-login-intro">Sign in with an active administrator account to manage the store.</p>
    {isLoading ? <div className="admin-login-loading"><Spinner label="Checking session" /> Checking administrator session…</div> : <form className="admin-login-form" onSubmit={submit}>
      {(error || sessionError) && <p className="admin-alert admin-alert--error" role="alert">{error || sessionError}</p>}
      <label htmlFor="admin-email">Email address</label><input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
      <label htmlFor="admin-password">Password</label><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      <button className="admin-primary-button" type="submit" disabled={busy}>{busy ? <><Spinner size="sm" label="Signing in" /> Verifying…</> : <><LockKeyhole size={16} /> Sign in securely</>}</button>
      <p className="admin-login-security">Administrator sessions are verified by secure server-side authentication.</p>
    </form>}
    <div className="admin-login-links"><a className="admin-login-store-link" href="/">Return to storefront</a>{import.meta.env.DEV && <a className="admin-login-store-link" href="/admin/preview">View read-only dashboard preview</a>}</div>
  </section></main>;
}
