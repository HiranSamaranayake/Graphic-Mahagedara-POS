import React, { useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { WelcomeProvider, useWelcome } from './context/WelcomeContext';
import { CompanyWelcomeOverlay } from './components/welcome/CompanyWelcomeOverlay';
import { StaffWelcomeOverlay } from './components/welcome/StaffWelcomeOverlay';
import { isSupabaseConfigured } from './lib/supabase';
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { DailyIncome } from './pages/DailyIncome';
import { Expenses } from './pages/Expenses';
import { Staff } from './pages/Staff';
import { Salaries } from './pages/Salaries';
import { Analytics } from './pages/Analytics';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { StaffAccounts } from './pages/StaffAccounts';
import { DailyPostCount } from './pages/DailyPostCount';
import { Login } from './pages/Login';

const WelcomeOverlays: React.FC = () => {
  const { user, loading } = useAuth();
  const {
    showCompanyWelcome,
    staffWelcome,
    completeCompanyWelcome,
    completeStaffWelcome,
    clearStaffWelcome,
  } = useWelcome();

  const hadUserRef = useRef<boolean>(false);

  // Clear any active staff welcome immediately upon sign-out
  useEffect(() => {
    if (user) {
      hadUserRef.current = true;
    } else if (hadUserRef.current && !loading) {
      hadUserRef.current = false;
      clearStaffWelcome();
    }
  }, [user, loading, clearStaffWelcome]);

  const isAuthenticated = !isSupabaseConfigured() || Boolean(user);

  if (staffWelcome.active && isAuthenticated) {
    return (
      <StaffWelcomeOverlay
        key={staffWelcome.runId}
        onComplete={completeStaffWelcome}
      />
    );
  }

  if (showCompanyWelcome && !staffWelcome.active) {
    return <CompanyWelcomeOverlay onComplete={completeCompanyWelcome} />;
  }

  return null;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <WelcomeProvider>
        <AppProvider>
          <WelcomeOverlays />
          <Router>
          <Routes>
            {/* Public Login Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/daily-income"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <DailyIncome />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/monthly-income"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <DailyIncome initialTab="monthly" />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/expenses"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Expenses />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/daily-post-count"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <DailyPostCount />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/salaries"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Salaries />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            {/* Admin Restricted Routes */}
            <Route
              path="/staff"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <Staff />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff-accounts"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <StaffAccounts />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <Analytics />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <Reports />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <MainLayout>
                    <Settings />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Fallback & Root Redirects */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          </Router>
        </AppProvider>
      </WelcomeProvider>
    </AuthProvider>
  );
};

export default App;
