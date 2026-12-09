import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { alertsApi } from '../services/api';
import { Activity, Bell, LogOut, User as UserIcon } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeAlertCount, setActiveAlertCount] = useState<number>(0);

  useEffect(() => {
    const fetchActiveAlerts = async () => {
      try {
        const alerts = await alertsApi.getAlerts({ active_only: true });
        setActiveAlertCount(alerts.length);
      } catch (err) {
        // Silently handle if unauthenticated
      }
    };
    if (user) {
      fetchActiveAlerts();
      const interval = setInterval(fetchActiveAlerts, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const getRoleTagClass = () => {
    if (!user) return '';
    if (user.role === 'ADMIN') return 'admin';
    if (user.role === 'ASHA_WORKER') return 'asha';
    return 'officer';
  };

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        <Activity className="navbar-logo-icon" size={24} />
        <div>
          <span>Smart Community Health</span>
          <span style={{ fontSize: '0.75rem', display: 'block', color: 'var(--text-muted)', fontWeight: 500 }}>
            Rural India Early Warning Surveillance
          </span>
        </div>
      </Link>

      <div className="navbar-actions">
        <button
          className="alert-badge-button"
          onClick={() => navigate('/alerts')}
          title="Active Early Warning Alerts"
        >
          <Bell size={20} />
          {activeAlertCount > 0 && <span className="alert-count-pill">{activeAlertCount}</span>}
        </button>

        {user && (
          <div className="user-profile-badge">
            <UserIcon size={16} color="var(--text-secondary)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.first_name || user.username}</span>
            <span className={`user-role-tag ${getRoleTagClass()}`}>
              {user.role === 'ADMIN' ? 'Admin' : user.role === 'ASHA_WORKER' ? 'ASHA Worker' : 'Health Officer'}
            </span>
            <button
              onClick={logout}
              className="btn btn-secondary btn-sm"
              style={{ padding: '4px 8px', marginLeft: '6px' }}
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
