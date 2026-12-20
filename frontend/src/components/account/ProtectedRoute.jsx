import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import Container from '../common/Container.jsx';
import Spinner from '../common/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { safeReturnDestination } from '../../utils/returnDestination.js';

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, sessionError, refreshSession } = useAuth();
  const location = useLocation();
  if (isLoading) return <section className="account-access-state"><Spinner label="Checking your account" /><p>Checking your account session...</p></section>;
  if (sessionError) return <section className="account-access-state"><Container size="narrow"><AlertCircle size={22} aria-hidden="true" /><h1 className="type-subheading">We couldn’t verify your session</h1><p>{sessionError}</p><button className="button button--outline" type="button" onClick={refreshSession}>Try again</button><Link className="account-access-state__link" to="/login" state={{ from: safeReturnDestination(`${location.pathname}${location.search}${location.hash}`) }}>Return to sign in <ArrowRight size={14} /></Link></Container></section>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: safeReturnDestination(`${location.pathname}${location.search}${location.hash}`) }} />;
  return <Outlet />;
}
