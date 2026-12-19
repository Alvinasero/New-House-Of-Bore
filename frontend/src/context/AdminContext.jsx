import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthServiceError } from '../services/authService.js';
import { adminService } from '../services/adminService.js';
import { hasAdminSession } from '../utils/adminAccess.js';

const AdminContext = createContext({ admin: null, isAuthenticated: false, isLoading: false, sessionError: '', login: async () => {}, logout: async () => {}, refreshSession: async () => {} });
export const useAdmin = () => useContext(AdminContext);

export function AdminProvider({ children }) {
  const location = useLocation();
  const [admin, setAdmin] = useState(null); const [isLoading, setIsLoading] = useState(false); const [sessionError, setSessionError] = useState(''); const [checked, setChecked] = useState(false);
  const refreshSession = useCallback(async () => {
    setIsLoading(true); setSessionError('');
    try {
      const current = await adminService.getSession();
      if (current && !hasAdminSession(current)) throw new AuthServiceError('The server session is not an active administrator account.', 'ADMIN_SESSION_INVALID');
      setAdmin(current); setChecked(true); return current;
    } catch (error) {
      if ([401, 403].includes(error.status)) { setAdmin(null); setChecked(true); return null; }
      setAdmin(null); setSessionError(error.message || 'Administrator session could not be verified.'); setChecked(true); return null;
    } finally { setIsLoading(false); }
  }, []);
  useEffect(() => {
    if (!location.pathname.startsWith('/admin') || checked) return;
    refreshSession();
  }, [location.pathname, checked, refreshSession]);
  useEffect(() => {
    const onExpired = () => { setAdmin(null); setSessionError('Your administrator session has expired. Please sign in again.'); setChecked(true); };
    window.addEventListener('house-of-bore:admin-session-expired', onExpired);
    return () => window.removeEventListener('house-of-bore:admin-session-expired', onExpired);
  }, []);
  const login = useCallback(async (credentials) => {
    const nextAdmin = await adminService.login(credentials);
    if (!hasAdminSession(nextAdmin)) throw new AuthServiceError('The administrator account could not be verified or is inactive.', 'ADMIN_SESSION_INVALID');
    setAdmin(nextAdmin); setSessionError(''); setChecked(true); return nextAdmin;
  }, []);
  const logout = useCallback(async () => {
    try { await adminService.logout(); } finally { setAdmin(null); setSessionError(''); setChecked(true); }
  }, []);
  const value = useMemo(() => ({ admin, isAuthenticated: hasAdminSession(admin), isLoading, sessionError, login, logout, refreshSession }), [admin, isLoading, sessionError, login, logout, refreshSession]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
