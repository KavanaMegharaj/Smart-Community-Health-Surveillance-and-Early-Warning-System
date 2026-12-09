import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/auth/LoginPage';
import { HomeDashboard } from './pages/HomeDashboard';
import { ASHADashboard } from './pages/asha/ASHADashboard';
import { HealthOfficerDashboard } from './pages/officer/HealthOfficerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { GISMapPage } from './pages/map/GISMapPage';
import { AlertsTriagePage } from './pages/alerts/AlertsTriagePage';
import { AnalyticsExtensionsPage } from './pages/extensions/AnalyticsExtensionsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Application Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Dynamic Role-Based Home Dashboard */}
            <Route index element={<HomeDashboard />} />

            {/* GIS Map View */}
            <Route path="map" element={<GISMapPage />} />

            {/* ASHA Worker Specific Routes */}
            <Route
              path="cases/new"
              element={
                <ProtectedRoute allowedRoles={['ASHA_WORKER', 'ADMIN']}>
                  <ASHADashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="water/new"
              element={
                <ProtectedRoute allowedRoles={['ASHA_WORKER', 'ADMIN']}>
                  <ASHADashboard />
                </ProtectedRoute>
              }
            />

            {/* Health Officer & Epidemiology Routes */}
            <Route
              path="cases"
              element={
                <ProtectedRoute allowedRoles={['HEALTH_OFFICER', 'ADMIN']}>
                  <HealthOfficerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="water"
              element={
                <ProtectedRoute allowedRoles={['HEALTH_OFFICER', 'ADMIN']}>
                  <HealthOfficerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="weather"
              element={
                <ProtectedRoute allowedRoles={['HEALTH_OFFICER', 'ADMIN']}>
                  <HealthOfficerDashboard />
                </ProtectedRoute>
              }
            />

            {/* Early Warning Alert Triage */}
            <Route
              path="alerts"
              element={
                <ProtectedRoute allowedRoles={['HEALTH_OFFICER', 'ADMIN']}>
                  <AlertsTriagePage />
                </ProtectedRoute>
              }
            />

            {/* Admin Management Routes */}
            <Route
              path="admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="sensors"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'HEALTH_OFFICER']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="data-quality"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Future Architecture */}
            <Route path="ml-extensions" element={<AnalyticsExtensionsPage />} />
          </Route>

          {/* Catch-all redirect to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
