import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  MapPin,
  FilePlus,
  Droplet,
  Radio,
  AlertTriangle,
  CloudSun,
  ShieldCheck,
  Cpu,
  Users,
  ClipboardList
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { isAdmin, isAsha, isHealthOfficer } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-nav">
        <div className="nav-section-title">Core Surveillance</div>
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/map" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <MapPin size={18} />
          <span>GIS Surveillance Map</span>
        </NavLink>

        {isAsha && (
          <>
            <div className="nav-section-title">ASHA Field Tools</div>
            <NavLink to="/cases/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <FilePlus size={18} />
              <span>Report Health Case</span>
            </NavLink>
            <NavLink to="/water/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Droplet size={18} />
              <span>Log Field Water Test</span>
            </NavLink>
          </>
        )}

        {(isHealthOfficer || isAdmin) && (
          <>
            <div className="nav-section-title">Epidemiology & Assets</div>
            <NavLink to="/cases" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ClipboardList size={18} />
              <span>Syndromic Records</span>
            </NavLink>
            <NavLink to="/water" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Droplet size={18} />
              <span>Water Quality</span>
            </NavLink>
            <NavLink to="/sensors" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Radio size={18} />
              <span>IoT Sensor Fleet</span>
            </NavLink>
            <NavLink to="/weather" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <CloudSun size={18} />
              <span>Live Open-Meteo</span>
            </NavLink>
            <NavLink to="/alerts" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <AlertTriangle size={18} />
              <span>Alerts & Triage</span>
            </NavLink>
          </>
        )}

        {isAdmin && (
          <>
            <div className="nav-section-title">System Administration</div>
            <NavLink to="/admin/users" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={18} />
              <span>User & Role RBAC</span>
            </NavLink>
            <NavLink to="/data-quality" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={18} />
              <span>Data Quality Console</span>
            </NavLink>
          </>
        )}

        <div className="nav-section-title">Future Architecture</div>
        <NavLink to="/ml-extensions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Cpu size={18} />
          <span>Phase 2 ML / XAI</span>
        </NavLink>
      </div>
    </aside>
  );
};
