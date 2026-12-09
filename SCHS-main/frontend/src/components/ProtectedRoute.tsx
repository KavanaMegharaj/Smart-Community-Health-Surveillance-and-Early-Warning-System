import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading surveillance portal...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role) && !user.is_admin_role) {
    return (
      <div className="unauthorized-container">
        <div className="unauthorized-card">
          <ShieldAlert className="unauthorized-icon" size={48} />
          <h2>Access Restricted</h2>
          <p>
            Your account role <strong>{user.role_display || user.role}</strong> does not have permission to access this module.
          </p>
          <a href="/" className="btn btn-primary">
            Return to My Dashboard
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
