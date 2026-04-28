import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Import pages
import SuperAdminDashboard from '../pages/super-admin/DashboardPage';
import AgenciesPage from '../pages/super-admin/AgenciesPage';
import SystemHealthPage from '../pages/super-admin/SystemHealthPage';
import RevenuePage from '../pages/super-admin/RevenuePage';

import AgencyDashboard from '../pages/agency/DashboardPage';
import GuardsPage from '../pages/agency/GuardsPage';
import SitesPage from '../pages/agency/SitesPage';
import LiveMapPage from '../pages/agency/LiveMapPage';
import AnalyticsPage from '../pages/agency/AnalyticsPage';
import SOSAlertsPage from '../pages/agency/SOSAlertsPage';
import ReportsPage from '../pages/agency/ReportsPage';

import ScripAdminDashboard from '../pages/scrip-admin/Dashboard';

export const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const navigation = {
    'super-admin': [
      { name: 'Dashboard', path: '/super-admin', icon: '📊' },
      { name: 'Agencies', path: '/super-admin/agencies', icon: '🏢' },
      { name: 'System Health', path: '/super-admin/system', icon: '⚙️' },
      { name: 'Revenue', path: '/super-admin/revenue', icon: '💰' },
    ],
    'agency-admin': [
      { name: 'Dashboard', path: '/agency', icon: '📊' },
      { name: 'Guards', path: '/agency/guards', icon: '👮' },
      { name: 'Sites', path: '/agency/sites', icon: '📍' },
      { name: 'Live Map', path: '/agency/live-map', icon: '🗺️' },
      { name: 'Analytics', path: '/agency/analytics', icon: '📈' },
      { name: 'Reports', path: '/agency/reports', icon: '📑' },
      { name: 'SOS Alerts', path: '/agency/sos', icon: '🚨' },
    ],
    'scrip-admin': [
      { name: 'SCRIP Dashboard', path: '/scrip-admin', icon: '📝' },
    ],
  };

  const currentNav = navigation[user?.role] || [];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-gray-800">
          <h1 className={`font-bold text-xl ${!sidebarOpen && 'hidden'}`}>
            🛡️ Grantsman
          </h1>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-200 hover:text-white transition-colors"
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 mt-8 px-2">
          {currentNav.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center px-4 py-3 mb-2 rounded-lg transition-colors ${
                location.pathname === item.path
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span className="text-2xl">{item.icon}</span>
              <span className={`ml-3 font-medium ${!sidebarOpen && 'hidden'}`}>
                {item.name}
              </span>
            </Link>
          ))}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-gray-800">
          <div className={`mb-3 ${!sidebarOpen && 'hidden'}`}>
            <p className="text-sm text-gray-400">Logged in as</p>
            <p className="font-medium truncate">{user?.fullName}</p>
            {user?.agencyName && (
              <p className="text-xs text-gray-400 truncate">{user.agencyName}</p>
            )}
          </div>
          <button
            onClick={logout}
            className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center justify-center"
          >
            <span className="text-xl mr-2">🚪</span>
            <span className={!sidebarOpen ? 'hidden' : ''}>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="bg-white shadow-sm p-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {user?.agencyName || 'System Administrator'}
            </h2>
            <p className="text-sm text-gray-500">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-800">{user?.fullName}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role?.replace('-', ' ')}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-lg">
              {user?.fullName?.[0]?.toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <Routes>
            {/* SCRIP Admin Route */}
            <Route path="/scrip-admin" element={<ScripAdminDashboard />} />

            {/* Super Admin Routes */}
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
            <Route path="/super-admin/agencies" element={<AgenciesPage />} />
            <Route path="/super-admin/system" element={<SystemHealthPage />} />
            <Route path="/super-admin/revenue" element={<RevenuePage />} />

            {/* Agency Admin Routes */}
            <Route path="/agency" element={<AgencyDashboard />} />
            <Route path="/agency/guards" element={<GuardsPage />} />
            <Route path="/agency/sites" element={<SitesPage />} />
            <Route path="/agency/live-map" element={<LiveMapPage />} />
            <Route path="/agency/analytics" element={<AnalyticsPage />} />
            <Route path="/agency/reports" element={<ReportsPage />} />
            <Route path="/agency/sos" element={<SOSAlertsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};









// import React, { useState } from 'react';
// import { Routes, Route, Link, useLocation } from 'react-router-dom';
// import { useAuth } from '../contexts/AuthContext';

// // Import pages
// import SuperAdminDashboard from '../pages/super-admin/DashboardPage';
// import AgenciesPage from '../pages/super-admin/AgenciesPage';
// import SystemHealthPage from '../pages/super-admin/SystemHealthPage';
// import RevenuePage from '../pages/super-admin/RevenuePage';

// import AgencyDashboard from '../pages/agency/DashboardPage';
// import GuardsPage from '../pages/agency/GuardsPage';
// import SitesPage from '../pages/agency/SitesPage';
// import LiveMapPage from '../pages/agency/LiveMapPage';
// import AnalyticsPage from '../pages/agency/AnalyticsPage';
// import SOSAlertsPage from '../pages/agency/SOSAlertsPage';
// import ReportsPage from '../pages/agency/ReportsPage';


// import ScripAdminDashboard from '../pages/scrip-admin/Dashboard';

// export const Layout = () => {
//   const { user, logout } = useAuth();
//   const location = useLocation();
//   const [sidebarOpen, setSidebarOpen] = useState(true);

//   const navigation = {
//     'super-admin': [
//       { name: 'Dashboard', path: '/super-admin', icon: '📊' },
//       { name: 'Agencies', path: '/super-admin/agencies', icon: '🏢' },
//       { name: 'System Health', path: '/super-admin/system', icon: '⚙️' },
//       { name: 'Revenue', path: '/super-admin/revenue', icon: '💰' },
//     ],
//     'agency-admin': [
//       { name: 'Dashboard', path: '/agency', icon: '📊' },
//       { name: 'Guards', path: '/agency/guards', icon: '👮' },
//       { name: 'Sites', path: '/agency/sites', icon: '📍' },
//       { name: 'Live Map', path: '/agency/live-map', icon: '🗺️' },
//       { name: 'Analytics', path: '/agency/analytics', icon: '📈' },
//       { name: 'Reports', path: '/agency/reports', icon: '📑' },
//       { name: 'SOS Alerts', path: '/agency/sos', icon: '🚨' },
//     ],

//     'scrip-admin': [
//       { name: 'SCRIP Dashboard', path: '/scrip-admin', icon: '📝' },
//     ],

//   const currentNav = navigation[user?.role] || [];

//   return (
//     <div className="flex h-screen bg-gray-100">
//       {/* Sidebar */}
//       <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
//         {/* Header */}
//         <div className="p-4 flex items-center justify-between border-b border-gray-800">
//           <h1 className={`font-bold text-xl ${!sidebarOpen && 'hidden'}`}>
//             🛡️ Grantsman
//           </h1>
//           <button
//             onClick={() => setSidebarOpen(!sidebarOpen)}
//             className="text-grantsman-200 hover:text-white transition-colors"
//           >
//             {sidebarOpen ? '◀' : '▶'}
//           </button>
//         </div>

//         {/* Navigation */}
//         <nav className="flex-1 mt-8 px-2">
//           {currentNav.map(item => (
//             <Link
//               key={item.path}
//               to={item.path}
//               className={`flex items-center px-4 py-3 mb-2 rounded-lg transition-colors ${
//                 location.pathname === item.path
//                   ? 'bg-grantsman-600 text-white'
//                   : 'text-gray-300 hover:bg-gray-800'
//               }`}
//             >
//               <span className="text-2xl">{item.icon}</span>
//               <span className={`ml-3 font-medium ${!sidebarOpen && 'hidden'}`}>
//                 {item.name}
//               </span>
//             </Link>
//           ))}
//         </nav>

//         {/* User Info & Logout */}
//         <div className="p-4 border-t border-gray-800">
//           <div className={`mb-3 ${!sidebarOpen && 'hidden'}`}>
//             <p className="text-sm text-gray-400">Logged in as</p>
//             <p className="font-medium truncate">{user?.fullName}</p>
//             {user?.agencyName && (
//               <p className="text-xs text-gray-400 truncate">{user.agencyName}</p>
//             )}
//           </div>
//           <button
//             onClick={logout}
//             className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center justify-center"
//           >
//             <span className="text-xl mr-2">🚪</span>
//             <span className={!sidebarOpen && 'hidden'}>Logout</span>
//           </button>
//         </div>
//       </div>

//       {/* Main Content */}
//       <div className="flex-1 flex flex-col overflow-hidden">
//         {/* Top Header */}
//         <header className="bg-white shadow-sm p-4 flex items-center justify-between">
//           <div>
//             <h2 className="text-xl font-semibold text-gray-800">
//               {user?.agencyName || 'System Administrator'}
//             </h2>
//             <p className="text-sm text-gray-500">
//               {new Date().toLocaleDateString('en-US', { 
//                 weekday: 'long', 
//                 year: 'numeric', 
//                 month: 'long', 
//                 day: 'numeric' 
//               })}
//             </p>
//           </div>
//           <div className="flex items-center space-x-4">
//             <div className="text-right">
//               <p className="text-sm font-medium text-gray-800">{user?.fullName}</p>
//               <p className="text-xs text-gray-500 capitalize">{user?.role?.replace('-', ' ')}</p>
//             </div>
//             <div className="w-10 h-10 rounded-full bg-grantsman-500 flex items-center justify-center text-white font-bold text-lg">
//               {user?.fullName?.[0]?.toUpperCase() || 'A'}
//             </div>
//           </div>
//         </header>

//         {/* Page Content */}
//         <main className="flex-1 overflow-auto p-6">
//           <Routes>
//             {/* SCRIP Admin Route */}
//             <Route
//               path="/scrip-admin"
//               element={
//                 <ProtectedRoute allowedRoles={['scrip-admin']}>
//                   <ScripAdminDashboard />
//                 </ProtectedRoute>
//               }
//             />
//             {/* Super Admin Routes */}
//             <Route
//               path="/super-admin"
//               element={
//                 <ProtectedRoute allowedRoles={['super-admin']}>
//                   <SuperAdminDashboard />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/super-admin/agencies"
//               element={
//                 <ProtectedRoute allowedRoles={['super-admin']}>
//                   <AgenciesPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/super-admin/system"
//               element={
//                 <ProtectedRoute allowedRoles={['super-admin']}>
//                   <SystemHealthPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/super-admin/revenue"
//               element={
//                 <ProtectedRoute allowedRoles={['super-admin']}>
//                   <RevenuePage />
//                 </ProtectedRoute>
//               }
//             />

//             {/* Agency Admin Routes */}
//             <Route
//               path="/agency"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <AgencyDashboard />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/guards"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <GuardsPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/sites"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <SitesPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/live-map"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <LiveMapPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/analytics"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <AnalyticsPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/reports"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <ReportsPage />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/agency/sos"
//               element={
//                 <ProtectedRoute allowedRoles={['agency-admin']}>
//                   <SOSAlertsPage />
//                 </ProtectedRoute>
//               }
//             />
//           </Routes>
//         </main>
//       </div>
//     </div>
//   );
// };