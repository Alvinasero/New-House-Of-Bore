import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import { FormLabel, Input } from '../../components/common/FormField.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { validateEmail, validateKenyanPhone, validateRequired } from '../../utils/customerValidation.js';

const fields = [
  { name: 'first_name', label: 'First name', autocomplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autocomplete: 'family-name' },
  { name: 'email', label: 'Email address', autocomplete: 'email', type: 'email' },
  { name: 'phone', label: 'Phone number', autocomplete: 'tel', type: 'tel' },
];

export default function ProfilePage() {
  const { customer, updateProfile } = useAuth();
  const [values, setValues] = useState({ first_name: '', last_name: '', email: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setValues({ first_name: customer?.first_name ?? '', last_name: customer?.last_name ?? '', email: customer?.email ?? '', phone: customer?.phone ?? '' });
  }, [customer]);

  const onChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setMessage('');
  };

  const cancelEdit = () => {
    setValues({ first_name: customer?.first_name ?? '', last_name: customer?.last_name ?? '', email: customer?.email ?? '', phone: customer?.phone ?? '' });
    setErrors({}); setMessage(''); setIsEditing(false);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const next = {
      first_name: validateRequired(values.first_name, 'First name'),
      last_name: validateRequired(values.last_name, 'Last name'),
      email: validateEmail(values.email),
      phone: validateKenyanPhone(values.phone),
    };
    Object.keys(next).forEach((key) => { if (!next[key]) delete next[key]; });
    setErrors(next);
    if (Object.keys(next).length) return;
    setIsSaving(true); setMessage('');
    const emailChanged = values.email.trim().toLowerCase() !== String(customer?.email ?? '').toLowerCase();
    try {
      const result = await updateProfile({ first_name: values.first_name.trim(), last_name: values.last_name.trim(), email: values.email.trim(), phone: values.phone.trim() });
      setTone('success');
      setMessage(emailChanged && result?.email_verification_required ? 'Your profile was saved. Follow the email verification steps returned by customer services.' : emailChanged ? 'Your profile was saved. The customer service may require verification before an email change becomes active.' : 'Your profile details were saved.');
      setIsEditing(false);
    } catch (requestError) {
      setTone('error');
      setMessage(requestError.message || 'We could not save your profile. Please try again.');
    } finally { setIsSaving(false); }
  };

  return <section className="account-subpage">
    <header className="account-section-heading account-section-heading--action"><div><p className="eyebrow">YOUR DETAILS</p><h2 className="type-subheading">Personal information</h2><p>Keep the contact details for your account up to date.</p></div>{!isEditing && <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>Edit profile</Button>}</header>
    {message && <AuthMessage tone={tone}>{message}</AuthMessage>}
    <form className="profile-form" onSubmit={onSubmit} noValidate>
      <div className="profile-form__grid">{fields.map(({ name, label, autocomplete, type = 'text' }) => <div className="auth-field" key={name}><FormLabel htmlFor={name} required>{label}</FormLabel><Input id={name} name={name} type={type} inputMode={type === 'tel' ? 'tel' : type === 'email' ? 'email' : undefined} autoComplete={autocomplete} value={values[name]} onChange={onChange} readOnly={!isEditing} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} required />{errors[name] && <span className="auth-field__error" id={`${name}-error`} role="alert">{errors[name]}</span>}</div>)}</div>
      <p className="account-form-note">Email address changes may need verification by customer services before taking effect.</p>
      {isEditing && <div className="profile-form__actions"><Button variant="outline" type="button" onClick={cancelEdit} disabled={isSaving}>Cancel</Button><Button type="submit" disabled={isSaving}>{isSaving ? <><Spinner size="sm" label="Saving profile" /> Saving</> : <>Save changes <ArrowRight size={15} /></>}</Button></div>}
    </form>
  </section>;
}
