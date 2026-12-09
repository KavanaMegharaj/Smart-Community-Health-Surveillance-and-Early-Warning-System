import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ASHADashboard } from './asha/ASHADashboard';
import { HealthOfficerDashboard } from './officer/HealthOfficerDashboard';
import { AdminDashboard } from './admin/AdminDashboard';

export const HomeDashboard: React.FC = () => {
  const { isAdmin, isAsha } = useAuth();

  if (isAsha) {
    return <ASHADashboard />;
  }

  if (isAdmin) {
    return <AdminDashboard />;
  }

  // Default to Health Officer / Epidemiologist view
  return <HealthOfficerDashboard />;
};
