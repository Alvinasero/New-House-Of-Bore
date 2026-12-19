import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Spinner from '../common/Spinner.jsx';
import { useAdmin } from '../../context/AdminContext.jsx';
import { canAccessAdminModule } from '../../utils/adminAccess.js';

export function AdminProtectedRoute() {
  const { isAuthenticated, isLoading, sessionError } = useAdmin(); const location = useLocation();
  if (isLoading) return <div className="admin-access-state"><Spinner label="Verifying administrator session" /><p>Verifying administrator session…</p></div>;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (sessionError) return <div className="admin-access-state"><AlertCircle size={24} /><h1>Administrator session unavailable</h1><p>{sessionError}</p><Link className="button button--outline" to="/admin/login">Return to admin sign in</Link>{import.meta.env.DEV && <Link className="button button--outline" to="/admin/preview">View read-only dashboard preview</Link>}</div>;
  return <Outlet />;
}

export function AdminPermissionRoute({ module }) {
  const { admin } = useAdmin();
  return canAccessAdminModule(admin, module) ? <Outlet /> : <div className="admin-access-state"><AlertCircle size={24} /><h1>Access not available</h1><p>Your administrator role does not include access to this module.</p></div>;
}
