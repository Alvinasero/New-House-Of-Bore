import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AuthServiceError, authService, isAuthApiConfigured } from '../services/authService.js';

const AuthContext = createContext({ customer: null, isAuthenticated: false, isLoading: true, sessionError: '', login: async () => {}, register: async () => {}, logout: async () => {}, updateProfile: async () => {} });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    setSessionError('');
    if (!isAuthApiConfigured) {
      setCustomer(null);
      setIsLoading(false);
      return null;
    }
    try {
      const current = await authService.restoreSession();
      setCustomer(current);
      return current;
    } catch (error) {
      setCustomer(null);
      setSessionError(error.message || 'We could not verify your account session.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
    const onExpired = () => { setCustomer(null); setSessionError('Your customer session has expired. Please sign in again.'); };
    window.addEventListener('house-of-bore:customer-session-expired', onExpired);
    return () => window.removeEventListener('house-of-bore:customer-session-expired', onExpired);
  }, [refreshSession]);

  const login = useCallback(async (credentials) => {
    try {
      const nextCustomer = await authService.login(credentials);
      if (!nextCustomer || typeof nextCustomer !== 'object' || !nextCustomer.customer_id) {
        throw new AuthServiceError('The server did not return a valid customer session.', 'INVALID_SESSION_RESPONSE');
      }
      setCustomer(nextCustomer);
      setSessionError('');
      return nextCustomer;
    } catch (error) {
      setCustomer(null);
      throw error;
    }
  }, []);

  const register = useCallback((details) => authService.register(details), []);

  const logout = useCallback(async () => {
    try {
      if (isAuthApiConfigured) await authService.logout();
    } finally {
      setCustomer(null);
      setSessionError('');
    }
  }, []);

  const updateProfile = useCallback(async (profile) => {
    const updated = await authService.updateProfile(profile);
    const merged = updated && typeof updated === 'object' ? { ...profile, ...updated } : profile;
    setCustomer((current) => ({ ...current, ...merged }));
    return merged;
  }, []);

  const value = useMemo(() => ({ customer, isAuthenticated: Boolean(customer?.customer_id), isLoading, sessionError, refreshSession, login, register, logout, updateProfile }), [customer, isLoading, sessionError, refreshSession, login, register, logout, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
