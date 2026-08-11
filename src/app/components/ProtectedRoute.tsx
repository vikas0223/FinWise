import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';

export function ProtectedRoute() {
  const { session, loading: authLoading }                  = useAuth();
  const { onboardingCompleted, setupDone, prefsLoading }   = useCurrency();
  const location                                           = useLocation();

  /* Still resolving auth or loading prefs from server */
  if (authLoading || prefsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F1FD]">
        <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  /* Not authenticated → onboarding splash */
  if (!session) {
    return <Navigate to="/welcome" replace />;
  }

  /* Authenticated but onboarding not done.
     - onboardingCompleted: new flag set at the end of the 3-step flow
     - setupDone: legacy — currency was selected (treat as onboarding done for existing users)
     Skip the redirect if already on the setup pages. */
  const onboardingDone = onboardingCompleted || setupDone;
  const setupPaths = ['/currency-setup', '/setup'];
  if (!onboardingDone && !setupPaths.includes(location.pathname)) {
    return <Navigate to="/currency-setup" replace />;
  }

  return <Outlet />;
}
