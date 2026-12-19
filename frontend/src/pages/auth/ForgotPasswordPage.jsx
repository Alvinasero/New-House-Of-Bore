import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import { FormLabel, Input } from '../../components/common/FormField.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import AuthPageShell from '../../components/auth/AuthPageShell.jsx';
import { authService } from '../../services/authService.js';
import { validateEmail } from '../../utils/customerValidation.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    const validation = validateEmail(email);
    setError(validation);
    if (validation) return;
    setIsSubmitting(true);
    setMessage('');
    try {
      await authService.requestPasswordReset(email.trim());
      setMessage('If an account uses this email, the password assistance instructions have been accepted for delivery.');
    } catch (requestError) {
      setMessage(requestError.message || 'We could not submit your request. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return <AuthPageShell eyebrow="ACCOUNT ASSISTANCE" title="Forgot your password?" description="Enter the email address associated with your account. We’ll ask customer services to prepare password assistance." variant="auth-page--forgot">
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="auth-field"><FormLabel htmlFor="email" required>Email address</FormLabel><Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => { setEmail(event.target.value); setError(''); setMessage(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'email-error' : undefined} required />{error && <span className="auth-field__error" id="email-error" role="alert">{error}</span>}</div>
      {message && <AuthMessage tone={message.startsWith('If an account') ? 'success' : 'error'}>{message}</AuthMessage>}
      <Button type="submit" className="auth-submit" disabled={isSubmitting}>{isSubmitting ? <><Spinner size="sm" label="Sending request" /> Sending request</> : <>Send reset instructions <ArrowRight size={16} aria-hidden="true" /></>}</Button>
      <p className="auth-form__switch"><Link to="/login">Return to sign in</Link></p>
    </form>
  </AuthPageShell>;
}
