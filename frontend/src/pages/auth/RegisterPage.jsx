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
import { validateEmail, validateKenyanPhone, validatePassword, validateRequired } from '../../utils/customerValidation.js';
import { returnDestinationFrom } from '../../utils/returnDestination.js';

const initialValues = { first_name: '', last_name: '', email: '', phone: '', password: '', confirm_password: '' };

export default function RegisterPage() {
  const { register, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState('error');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setMessage('');
  };

  const validate = () => {
    const next = {};
    next.first_name = validateRequired(values.first_name, 'First name');
    next.last_name = validateRequired(values.last_name, 'Last name');
    next.email = validateEmail(values.email);
    next.phone = validateKenyanPhone(values.phone);
    next.password = validatePassword(values.password);
    if (!values.confirm_password) next.confirm_password = 'Confirm your password.';
    else if (values.password !== values.confirm_password) next.confirm_password = 'Passwords do not match.';
    Object.keys(next).forEach((key) => { if (!next[key]) delete next[key]; });
    return next;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setIsSubmitting(true);
    setMessage('');
    try {
      await register({ first_name: values.first_name.trim(), last_name: values.last_name.trim(), email: values.email.trim(), phone: values.phone.trim(), password: values.password, confirm_password: values.confirm_password });
      await login({ email: values.email.trim(), password: values.password });
      setValues(initialValues);
      navigate(returnDestinationFrom(location), { replace: true });
    } catch (error) {
      setTone('error');
      setMessage(error.message || 'We could not create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return <AuthPageShell eyebrow="JOIN THE HOUSE" title="Create your account" description="A considered experience begins with you." variant="auth-page--register">
    <form className="auth-form auth-form--register" onSubmit={onSubmit} noValidate>
      <div className="auth-form__two-col">
        <div className="auth-field"><FormLabel htmlFor="first_name" required>First name</FormLabel><Input id="first_name" name="first_name" autoComplete="given-name" value={values.first_name} onChange={onChange} aria-invalid={Boolean(errors.first_name)} aria-describedby={errors.first_name ? 'first_name-error' : undefined} required />{errors.first_name && <span className="auth-field__error" id="first_name-error" role="alert">{errors.first_name}</span>}</div>
        <div className="auth-field"><FormLabel htmlFor="last_name" required>Last name</FormLabel><Input id="last_name" name="last_name" autoComplete="family-name" value={values.last_name} onChange={onChange} aria-invalid={Boolean(errors.last_name)} aria-describedby={errors.last_name ? 'last_name-error' : undefined} required />{errors.last_name && <span className="auth-field__error" id="last_name-error" role="alert">{errors.last_name}</span>}</div>
      </div>
      <div className="auth-field"><FormLabel htmlFor="email" required>Email address</FormLabel><Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={onChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} required />{errors.email && <span className="auth-field__error" id="email-error" role="alert">{errors.email}</span>}</div>
      <div className="auth-field"><FormLabel htmlFor="phone" required>Phone number <span className="form-hint">Kenya</span></FormLabel><Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={values.phone} onChange={onChange} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'phone-error' : undefined} required />{errors.phone && <span className="auth-field__error" id="phone-error" role="alert">{errors.phone}</span>}</div>
      <PasswordField id="password" label="Password" value={values.password} onChange={onChange} autoComplete="new-password" error={errors.password} hint="At least 8 characters, including a letter and a number." />
      <PasswordField id="confirm_password" label="Confirm password" value={values.confirm_password} onChange={onChange} autoComplete="new-password" error={errors.confirm_password} />
      {message && <AuthMessage tone={tone}>{message}</AuthMessage>}
      <Button type="submit" className="auth-submit" disabled={isSubmitting}>{isSubmitting ? <><Spinner size="sm" label="Creating account" /> Creating account</> : <>Create account <ArrowRight size={16} aria-hidden="true" /></>}</Button>
      <p className="auth-form__switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </form>
  </AuthPageShell>;
}
