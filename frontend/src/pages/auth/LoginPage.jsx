import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import { FormLabel, Input } from '../../components/common/FormField.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import AuthPageShell from '../../components/auth/AuthPageShell.jsx';
import PasswordField from '../../components/auth/PasswordField.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { validateEmail } from '../../utils/customerValidation.js';
import { returnDestinationFrom } from '../../utils/returnDestination.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setMessage('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (validateEmail(values.email)) nextErrors.email = validateEmail(values.email);
    if (!values.password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setIsSubmitting(true);
    setMessage('');
    try {
      await login({ email: values.email.trim(), password: values.password });
      setValues((current) => ({ ...current, password: '' }));
      navigate(returnDestinationFrom(location), { replace: true });
    } catch (error) {
      setMessage(error.message || 'We could not sign you in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return <AuthPageShell eyebrow="CUSTOMER SIGN IN" title="Welcome back" description="Sign in to revisit your details and keep your considered pieces together." variant="auth-page--login">
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="auth-field"><FormLabel htmlFor="email" required>Email address</FormLabel><Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={onChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} required />{errors.email && <span className="auth-field__error" id="email-error" role="alert">{errors.email}</span>}</div>
      <PasswordField id="password" label="Password" value={values.password} onChange={onChange} autoComplete="current-password" error={errors.password} />
      <div className="auth-form__meta"><Link to="/forgot-password">Forgot password?</Link></div>
      {message && <AuthMessage tone="error">{message}</AuthMessage>}
      <Button type="submit" className="auth-submit" disabled={isSubmitting}>{isSubmitting ? <><Spinner size="sm" label="Signing in" /> Signing in</> : <>Sign in <ArrowRight size={16} aria-hidden="true" /></>}</Button>
      <p className="auth-form__switch">New to House of Bore? <Link to="/register">Create an account</Link></p>
    </form>
  </AuthPageShell>;
}
