import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import { FormLabel, Input } from '../../components/common/FormField.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import AuthPageShell from '../../components/auth/AuthPageShell.jsx';
import PasswordField from '../../components/auth/PasswordField.jsx';
import { authService } from '../../services/authService.js';
import { validatePassword } from '../../utils/customerValidation.js';

export default function ResetPasswordPage() {
  const [params] = useSearchParams(); const token = params.get('token') ?? '';
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [error, setError] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); const validation = validatePassword(password); if (validation) return setError(validation); if (password !== confirm) return setError('Passwords do not match.'); setBusy(true); setError(''); try { await authService.resetPassword({ token, new_password: password, confirm_password: confirm }); setDone(true); setPassword(''); setConfirm(''); } catch (x) { setError(x.message || 'This reset link is invalid or expired.'); } finally { setBusy(false); } };
  return <AuthPageShell eyebrow="ACCOUNT ASSISTANCE" title="Choose a new password" description="Reset links expire after 30 minutes and can only be used once." variant="auth-page--forgot">{done ? <><AuthMessage tone="success">Your password has been reset. Sign in with the new password.</AuthMessage><Link to="/login">Return to sign in <ArrowRight size={14} /></Link></> : <form className="auth-form" onSubmit={submit} noValidate>{!token && <AuthMessage tone="error">This reset link is missing its token. Request a new link.</AuthMessage>}<PasswordField id="password" label="New password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" hint="At least 12 characters, including a letter and a number." /><div className="auth-field"><FormLabel htmlFor="confirm-password" required>Confirm new password</FormLabel><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required /></div>{error && <AuthMessage tone="error">{error}</AuthMessage>}<Button className="auth-submit" type="submit" disabled={busy || !token}>{busy ? <><Spinner size="sm" label="Resetting password" /> Resetting password</> : <>Reset password <ArrowRight size={15} /></>}</Button><p className="auth-form__switch"><Link to="/forgot-password">Request another reset link</Link></p></form>}</AuthPageShell>;
}
