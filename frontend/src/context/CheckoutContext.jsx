import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const STORAGE_KEY = 'house-of-bore-checkout-v1';
const emptyCheckout = {
  customer: { first_name: '', last_name: '', email: '', phone: '' },
  createAccountAfterCheckout: false,
  address: { recipient_name: '', phone: '', county: '', town: '', area: '', address_details: '', delivery_instructions: '' },
  savedAddressId: '',
  deliverySelectionId: '',
  paymentMethod: '',
  mpesaPhone: '',
  promotion: { code: '', status: 'idle', discountAmount: 0, message: '' },
  completedStages: [],
};

function readCheckout() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    if (!stored || typeof stored !== 'object') return emptyCheckout;
    return {
      ...emptyCheckout,
      ...stored,
      mpesaPhone: '',
      customer: { ...emptyCheckout.customer, ...stored.customer },
      address: { ...emptyCheckout.address, ...stored.address },
      promotion: {
        ...emptyCheckout.promotion,
        ...stored.promotion,
        status: stored.promotion?.code ? 'pending' : 'idle',
        discountAmount: 0,
        message: stored.promotion?.code ? 'Reapply this code to confirm it is still valid.' : '',
      },
      completedStages: Array.isArray(stored.completedStages) ? stored.completedStages : [],
    };
  } catch { return emptyCheckout; }
}

const CheckoutContext = createContext(null);
export const useCheckout = () => useContext(CheckoutContext);

export function CheckoutProvider({ children }) {
  const { customer: accountCustomer, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [checkout, setCheckout] = useState(readCheckout);
  const [deliveryOptions, setDeliveryOptions] = useState([]);
  const [deliveryZone, setDeliveryZone] = useState(null);

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...checkout, mpesaPhone: '' })); } catch { /* Checkout remains available for this visit if storage is unavailable. */ }
  }, [checkout]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated || !accountCustomer) return;
    setCheckout((current) => {
      const customer = {
        first_name: current.customer.first_name || accountCustomer.first_name || '',
        last_name: current.customer.last_name || accountCustomer.last_name || '',
        email: current.customer.email || accountCustomer.email || '',
        phone: current.customer.phone || accountCustomer.phone || '',
      };
      if (Object.keys(customer).every((key) => customer[key] === current.customer[key])) return current;
      return { ...current, customer, address: { ...current.address, recipient_name: current.address.recipient_name || [customer.first_name, customer.last_name].filter(Boolean).join(' '), phone: current.address.phone || customer.phone } };
    });
  }, [accountCustomer, isAuthenticated, isAuthLoading]);

  const updateCustomer = useCallback((patch) => setCheckout((current) => ({ ...current, customer: { ...current.customer, ...patch } })), []);
  const updateAddress = useCallback((patch, { preserveSavedId = false } = {}) => setCheckout((current) => ({ ...current, address: { ...current.address, ...patch }, savedAddressId: preserveSavedId ? current.savedAddressId : '' })), []);
  const updateCheckout = useCallback((patch) => setCheckout((current) => ({ ...current, ...patch })), []);
  const updatePromotion = useCallback((promotion) => setCheckout((current) => ({ ...current, promotion: { ...current.promotion, ...promotion } })), []);
  const markComplete = useCallback((stage) => setCheckout((current) => ({ ...current, completedStages: [...new Set([...current.completedStages, stage])] })), []);
  const clearCheckout = useCallback(() => { setCheckout(emptyCheckout); setDeliveryOptions([]); setDeliveryZone(null); try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* Ignore unavailable session storage. */ } }, []);
  const updateDeliveryQuote = useCallback(({ options = [], zone = null } = {}) => { setDeliveryOptions(Array.isArray(options) ? options : []); setDeliveryZone(zone); }, []);

  const value = useMemo(() => ({ ...checkout, deliveryOptions, deliveryZone, updateCustomer, updateAddress, updateCheckout, updatePromotion, markComplete, clearCheckout, updateDeliveryQuote }), [checkout, deliveryOptions, deliveryZone, updateCustomer, updateAddress, updateCheckout, updatePromotion, markComplete, clearCheckout, updateDeliveryQuote]);
  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}
