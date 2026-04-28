import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';
import { authAPI } from '../../api/endpoints/auth';
import { handleApiError } from '../../api/client';

const LoginPage = () => {
  const { login } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  
  const [role, setRole] = useState('agency-admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { accessToken, user } = await authAPI.login({
        email,
        password,
      });

      login(user, accessToken);
      addNotification(`Welcome back, ${user.fullName || user.email}!`, 'success');

      const userRole = user.role || user.userType;
      navigate(userRole === 'super-admin' || userRole === 'admin' ? '/super-admin' : '/agency');
    } catch (error) {
      const apiError = handleApiError(error);
      addNotification(apiError.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Auto-fill email based on role
  React.useEffect(() => {
    if (role === 'super-admin') {
      setEmail('admin@grantsman.com');
      setPassword('admin123');
    } else {
      setEmail('manager@securewatch.cm');
      setPassword('admin123');
    }
  }, [role]);

  React.useEffect(() => {
    let isActive = true;
    const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const healthUrl = `${apiBase.replace(/\/api\/?$/, '')}/health`;

    fetch(healthUrl)
      .then((response) => {
        if (!isActive) return;
        setApiStatus(response.ok ? 'online' : 'offline');
      })
      .catch(() => {
        if (!isActive) return;
        setApiStatus('offline');
      });

    return () => {
      isActive = false;
    };
  }, []);

  const statusLabel =
    apiStatus === 'online'
      ? 'API online'
      : apiStatus === 'offline'
      ? 'API offline'
      : 'Checking API...';

  const statusClasses =
    apiStatus === 'online'
      ? 'bg-green-100 text-green-800 border-green-200'
      : apiStatus === 'offline'
      ? 'bg-red-100 text-red-800 border-red-200'
      : 'bg-gray-100 text-gray-700 border-gray-200';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-grantsman-100 rounded-full mb-4">
            <span className="text-5xl">🛡️</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Grantsman</h1>
          <p className="text-gray-600">The Digital Shield for Security Teams</p>
          <div className="mt-3 flex justify-center">
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${statusClasses}`}>
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          {/* Role Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Login As
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              <option value="super-admin">🔧 Super Admin (Platform Owner)</option>
              <option value="agency-admin">🏢 Agency Manager</option>
            </select>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-grantsman-600 hover:bg-grantsman-700 disabled:bg-grantsman-400 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Signing In...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        {/* Demo Info */}
        <div className="mt-6 p-4 bg-grantsman-50 rounded-lg border border-grantsman-200">
          <p className="text-xs text-grantsman-800 font-medium mb-2">
            🔐 <strong>Use seeded credentials</strong>
          </p>
          <ul className="text-xs text-grantsman-700 space-y-1">
            <li>• Select your role above</li>
            <li>• Credentials are pre-filled from seed data</li>
            <li>• Click "Sign In" to access the dashboard</li>
          </ul>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            © 2026 Grantsman. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;