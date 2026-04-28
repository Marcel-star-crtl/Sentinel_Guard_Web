import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { Layout } from './components/Layout';
import LoginPage from './pages/public/LoginPage';
import UnauthorizedPage from './pages/public/UnauthorizedPage';
import ScripStatusTracker from './pages/scrip-admin/StatusTracker';
import ScripLogin from './pages/scrip-admin/Login';
import ScripAccount from './pages/scrip-admin/Account';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="/scrip/track" element={<ScripStatusTracker />} />
            <Route path="/scrip/login" element={<ScripLogin />} />
            <Route path="/scrip/account" element={<ScripAccount />} />
            <Route path="/*" element={<Layout />} />
            <Route path="/" element={<Navigate to="/login" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;