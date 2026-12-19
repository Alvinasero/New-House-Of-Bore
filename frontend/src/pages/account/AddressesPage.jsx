import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Star, Trash2, Pencil, Check } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import { FormLabel, Input, Select, Textarea } from '../../components/common/FormField.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import Modal from '../../components/common/Modal.jsx';
import AuthMessage from '../../components/auth/AuthMessage.jsx';
import { authService } from '../../services/authService.js';
import { validateKenyanPhone, validateRequired } from '../../utils/customerValidation.js';

const counties = ['Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu', 'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado', 'Kakamega', 'Kericho', 'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui', 'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera', 'Marsabit', 'Meru', 'Migori', 'Mombasa', "Murang'a", 'Nairobi', 'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri', 'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River', 'Tharaka-Nithi', 'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'];
const emptyAddress = { recipient_name: '', phone: '', county: '', town: '', area: '', address_details: '', is_default: false };

export default function AddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [deletingAddress, setDeletingAddress] = useState(null);
  const [values, setValues] = useState(emptyAddress);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState('info');

  const loadAddresses = useCallback(async ({ clearMessage = true } = {}) => {
    setLoading(true); if (clearMessage) setMessage('');
    try {
      const result = await authService.getAddresses();
      setAddresses(Array.isArray(result) ? result : []);
    } catch (error) { setTone('error'); setMessage(error.message || 'We could not load your addresses.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAddresses(); }, [loadAddresses]);

  const openCreate = () => { setEditingAddress({ mode: 'create', id: null }); setValues(emptyAddress); setErrors({}); setMessage(''); };
  const openEdit = (address) => {
    setEditingAddress({ mode: 'edit', id: address.address_id });
    setValues({ recipient_name: address.recipient_name ?? '', phone: address.phone ?? '', county: address.county ?? '', town: address.town ?? '', area: address.area ?? '', address_details: address.address_details ?? '', is_default: Boolean(address.is_default) });
    setErrors({}); setMessage('');
  };
  const closeEditor = () => { if (!isSaving) setEditingAddress(null); };
  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const submitAddress = async (event) => {
    event.preventDefault();
    const next = {
      recipient_name: validateRequired(values.recipient_name, 'Recipient name'),
      phone: validateKenyanPhone(values.phone),
      county: validateRequired(values.county, 'County'),
      town: validateRequired(values.town, 'Town or city'),
      address_details: validateRequired(values.address_details, 'Address details'),
    };
    Object.keys(next).forEach((key) => { if (!next[key]) delete next[key]; });
    setErrors(next);
    if (Object.keys(next).length) return;
    setIsSaving(true); setMessage('');
    const payload = { recipient_name: values.recipient_name.trim(), phone: values.phone.trim(), county: values.county, town: values.town.trim(), area: values.area.trim(), address_details: values.address_details.trim(), is_default: Boolean(values.is_default) };
    try {
      if (editingAddress.mode === 'edit') await authService.updateAddress(editingAddress.id, payload);
      else await authService.createAddress(payload);
      setEditingAddress(null); setTone('success'); setMessage(editingAddress.mode === 'edit' ? 'Your address was updated.' : 'Your address was added.');
      await loadAddresses({ clearMessage: false });
    } catch (error) { setTone('error'); setMessage(error.message || 'We could not save that address.'); }
    finally { setIsSaving(false); }
  };

  const setDefault = async (address) => {
    setMessage('');
    try {
      await authService.updateAddress(address.address_id, { recipient_name: address.recipient_name, phone: address.phone, county: address.county, town: address.town, area: address.area, address_details: address.address_details, is_default: true });
      setTone('success'); setMessage('Your default delivery address was updated.'); await loadAddresses({ clearMessage: false });
    } catch (error) { setTone('error'); setMessage(error.message || 'We could not update the default address.'); }
  };

  const removeAddress = async () => {
    if (!deletingAddress) return;
    setIsSaving(true); setMessage('');
    try {
      await authService.deleteAddress(deletingAddress.address_id);
      setDeletingAddress(null); setTone('success'); setMessage('The address was removed.'); await loadAddresses({ clearMessage: false });
    } catch (error) { setTone('error'); setMessage(error.message || 'We could not remove that address.'); }
    finally { setIsSaving(false); }
  };

  return <section className="account-subpage">
    <header className="account-section-heading account-section-heading--action"><div><p className="eyebrow">DELIVERY DETAILS</p><h2 className="type-subheading">My addresses</h2><p>Save delivery destinations across Kenya for future orders.</p></div><Button onClick={openCreate}><Plus size={15} aria-hidden="true" /> Add address</Button></header>
    {message && <AuthMessage tone={tone}>{message}</AuthMessage>}
    {loading ? <div className="account-loading"><Spinner label="Loading addresses" /><span>Loading your addresses...</span></div> : addresses.length ? <div className="address-list">{addresses.map((address) => <article className="address-card" key={address.address_id}>
      <div className="address-card__icon"><MapPin size={18} aria-hidden="true" /></div>
      <div className="address-card__content"><div className="address-card__heading"><h3>{address.recipient_name || 'Delivery recipient'}</h3>{address.is_default && <span className="address-default"><Star size={12} fill="currentColor" /> Default</span>}</div><p>{address.phone}</p><p>{[address.area, address.town, address.county].filter(Boolean).join(', ')}</p><p>{address.address_details}</p></div>
      <div className="address-card__actions"><button type="button" onClick={() => openEdit(address)} aria-label={`Edit address for ${address.recipient_name}`}><Pencil size={15} /> Edit</button>{!address.is_default && <button type="button" onClick={() => setDefault(address)}><Check size={15} /> Set default</button>}<button className="is-danger" type="button" onClick={() => setDeletingAddress(address)} aria-label={`Delete address for ${address.recipient_name}`}><Trash2 size={15} /> Delete</button></div>
    </article>)}</div> : <div className="account-empty-state"><MapPin size={25} aria-hidden="true" /><h3>No saved addresses</h3><p>Add a delivery address when you are ready. Addresses are loaded from your customer account.</p><Button variant="outline" onClick={openCreate}><Plus size={15} /> Add your first address</Button></div>}

    <Modal open={Boolean(editingAddress)} onClose={closeEditor} title={editingAddress?.mode === 'edit' ? 'Edit delivery address' : 'Add delivery address'} labelledBy="address-modal-title">
      <form className="address-form" onSubmit={submitAddress} noValidate>
        <div className="auth-field"><FormLabel htmlFor="recipient_name" required>Recipient name</FormLabel><Input id="recipient_name" name="recipient_name" autoComplete="name" value={values.recipient_name} onChange={onChange} aria-invalid={Boolean(errors.recipient_name)} required />{errors.recipient_name && <span className="auth-field__error" role="alert">{errors.recipient_name}</span>}</div>
        <div className="auth-form__two-col"><div className="auth-field"><FormLabel htmlFor="address-phone" required>Phone number</FormLabel><Input id="address-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={values.phone} onChange={onChange} aria-invalid={Boolean(errors.phone)} required />{errors.phone && <span className="auth-field__error" role="alert">{errors.phone}</span>}</div><div className="auth-field"><FormLabel htmlFor="county" required>County</FormLabel><Select id="county" name="county" value={values.county} onChange={onChange} aria-invalid={Boolean(errors.county)} required><option value="">Select county</option>{counties.map((county) => <option key={county} value={county}>{county}</option>)}</Select>{errors.county && <span className="auth-field__error" role="alert">{errors.county}</span>}</div></div>
        <div className="auth-form__two-col"><div className="auth-field"><FormLabel htmlFor="town" required>Town or city</FormLabel><Input id="town" name="town" autoComplete="address-level2" value={values.town} onChange={onChange} aria-invalid={Boolean(errors.town)} required />{errors.town && <span className="auth-field__error" role="alert">{errors.town}</span>}</div><div className="auth-field"><FormLabel htmlFor="area">Area / estate</FormLabel><Input id="area" name="area" autoComplete="address-line2" value={values.area} onChange={onChange} /></div></div>
        <div className="auth-field"><FormLabel htmlFor="address_details" required>Building, street or delivery directions</FormLabel><Textarea id="address_details" name="address_details" autoComplete="street-address" value={values.address_details} onChange={onChange} aria-invalid={Boolean(errors.address_details)} required />{errors.address_details && <span className="auth-field__error" role="alert">{errors.address_details}</span>}</div>
        <label className="account-checkbox"><input type="checkbox" name="is_default" checked={values.is_default} onChange={onChange} /><span>Set as my default delivery address</span></label>
        <div className="modal__actions"><Button variant="outline" type="button" onClick={closeEditor} disabled={isSaving}>Cancel</Button><Button type="submit" disabled={isSaving}>{isSaving ? <><Spinner size="sm" label="Saving address" /> Saving</> : 'Save address'}</Button></div>
      </form>
    </Modal>
    <Modal open={Boolean(deletingAddress)} onClose={() => !isSaving && setDeletingAddress(null)} title="Remove this address?" labelledBy="delete-address-title">
      <p className="address-delete-copy">Remove the saved address for <strong>{deletingAddress?.recipient_name}</strong>? This will only remove the address from your customer account.</p>
      <div className="modal__actions"><Button variant="outline" type="button" onClick={() => setDeletingAddress(null)} disabled={isSaving}>Keep address</Button><Button type="button" className="account-delete-confirm" onClick={removeAddress} disabled={isSaving}>{isSaving ? <><Spinner size="sm" label="Removing address" /> Removing</> : 'Remove address'}</Button></div>
    </Modal>
  </section>;
}
