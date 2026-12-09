import React, { useEffect, useState } from 'react';
import {
  authApi,
  sensorsApi,
  dataQualityApi,
  locationsApi,
  surveillanceApi
} from '../../services/api';
import type {
  User,
  SensorNode,
  DataQualitySummary,
  Village,
  PrimaryHealthCenter,
  District,
  Block,
  HealthCaseReport
} from '../../types';
import {
  Users,
  Radio,
  ShieldCheck,
  Plus,
  RefreshCw,
  BatteryCharging,
  Wifi,
  CheckCircle2,
  AlertCircle,
  Activity,
  MapPin,
  ClipboardList
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'sensors' | 'data_quality' | 'surveillance'>('users');
  const [usersList, setUsersList] = useState<User[]>([]);
  const [sensorNodes, setSensorNodes] = useState<SensorNode[]>([]);
  const [dataQuality, setDataQuality] = useState<DataQualitySummary | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [taluks, setTaluks] = useState<Block[]>([]);
  const [selectedTalukId, setSelectedTalukId] = useState<string>('');
  const [villages, setVillages] = useState<Village[]>([]);
  const [phcs, setPhcs] = useState<PrimaryHealthCenter[]>([]);
  const [allCases, setAllCases] = useState<HealthCaseReport[]>([]);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState<boolean>(false);

  // New user form state
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newRole, setNewRole] = useState<'ADMIN' | 'ASHA_WORKER' | 'HEALTH_OFFICER'>('ASHA_WORKER');
  const [newPhone, setNewPhone] = useState('');
  const [newEmpId, setNewEmpId] = useState('');
  const [newAssignedVillage, setNewAssignedVillage] = useState('');
  const [newAssignedPhc, setNewAssignedPhc] = useState('');
  const [userCreateError, setUserCreateError] = useState<string | null>(null);
  const [userCreateSuccess, setUserCreateSuccess] = useState<string | null>(null);

  const loadAdminData = async () => {
    try {
      const [uList, sNodes, quality, dList, vList, phcList, cases] = await Promise.all([
        authApi.getUsers(),
        sensorsApi.getNodes(),
        dataQualityApi.getSummary(),
        locationsApi.getDistricts({ state_code: 'KA' }),
        locationsApi.getVillages({ state_code: 'KA' }),
        locationsApi.getPHCs({ state_code: 'KA' }),
        surveillanceApi.getCases(),
      ]);

      setUsersList(uList);
      setSensorNodes(sNodes);
      setDataQuality(quality);
      setDistricts(dList);
      setVillages(vList);
      setPhcs(phcList);
      setAllCases(cases);
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // Filter taluks when district changes
  useEffect(() => {
    const fetchTaluks = async () => {
      if (!selectedDistrictId) {
        setTaluks([]);
        setSelectedTalukId('');
        const cases = await surveillanceApi.getCases();
        setAllCases(cases);
        return;
      }
      try {
        const [bList, cases] = await Promise.all([
          locationsApi.getBlocks({ district_id: selectedDistrictId }),
          surveillanceApi.getCases({ district_id: selectedDistrictId }),
        ]);
        setTaluks(bList);
        setSelectedTalukId('');
        setAllCases(cases);
      } catch (err) {
        console.error('Failed to filter taluks for admin:', err);
      }
    };
    fetchTaluks();
  }, [selectedDistrictId]);

  // Filter cases when taluk changes
  useEffect(() => {
    const fetchFilteredCases = async () => {
      try {
        const cases = await surveillanceApi.getCases({
          district_id: selectedDistrictId || undefined,
          block_id: selectedTalukId || undefined,
        });
        setAllCases(cases);
      } catch (err) {
        console.error('Failed to fetch filtered cases for admin:', err);
      }
    };
    fetchFilteredCases();
  }, [selectedTalukId]);

  const handleRunAudit = async () => {
    setIsAuditing(true);
    try {
      await dataQualityApi.runAudit();
      const updatedQuality = await dataQualityApi.getSummary();
      setDataQuality(updatedQuality);
    } catch (err) {
      console.error('Audit execution failed:', err);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserCreateError(null);
    setUserCreateSuccess(null);

    try {
      await authApi.createUser({
        username: newUsername,
        password: newPassword,
        email: newEmail,
        first_name: newFirstName,
        last_name: newLastName,
        role: newRole,
        phone_number: newPhone,
        employee_id: newEmpId,
        assigned_village: newRole === 'ASHA_WORKER' ? newAssignedVillage || null : null,
        assigned_phc: newRole === 'HEALTH_OFFICER' ? newAssignedPhc || null : null,
      });

      setUserCreateSuccess(`User ${newUsername} successfully created.`);
      setShowCreateUserModal(false);
      setNewUsername('');
      setNewPassword('');
      setNewEmail('');
      setNewFirstName('');
      setNewLastName('');
      setNewPhone('');
      setNewEmpId('');
      await loadAdminData();
    } catch (err: any) {
      console.error('User creation failed:', err);
      setUserCreateError(err.response?.data?.username?.[0] || err.response?.data?.detail || 'Failed to create user.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>System Administration & Surveillance Registry</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            User RBAC provisioning, Karnataka location monitoring, syndromic surveillance stream, IoT device fleet, and data quality integrity
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>User RBAC ({usersList.length})</span>
          </button>
          <button
            className={`btn ${activeTab === 'surveillance' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('surveillance')}
          >
            <ClipboardList size={16} />
            <span>Surveillance Stream ({allCases.length})</span>
          </button>
          <button
            className={`btn ${activeTab === 'sensors' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('sensors')}
          >
            <Radio size={16} />
            <span>IoT Sensor Fleet ({sensorNodes.length})</span>
          </button>
          <button
            className={`btn ${activeTab === 'data_quality' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('data_quality')}
          >
            <ShieldCheck size={16} />
            <span>Data Quality Console</span>
          </button>
        </div>
      </div>

      {/* TAB 1: User Management */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Users size={20} color="var(--accent-teal)" />
              Authorized User Accounts & Role Permissions
            </h2>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreateUserModal(true)}>
              <Plus size={14} />
              <span>Provision User</span>
            </button>
          </div>

          {userCreateSuccess && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', background: 'var(--status-safe-bg)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-md)', color: 'var(--status-safe)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} />
              <span>{userCreateSuccess}</span>
            </div>
          )}

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Full Name & Email</th>
                  <th>Role</th>
                  <th>Assigned Jurisdiction</th>
                  <th>Employee ID</th>
                  <th>Created At</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{u.username}</td>
                    <td>
                      <div>{u.first_name} {u.last_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email || 'No email registered'}</div>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'ADMIN' ? 'badge-critical' : u.role === 'HEALTH_OFFICER' ? 'badge-high' : 'badge-info'}`}>
                        {u.role_display}
                      </span>
                    </td>
                    <td>
                      {u.role === 'ASHA_WORKER'
                        ? u.assigned_village_name || 'All Assigned Villages'
                        : u.role === 'HEALTH_OFFICER'
                        ? u.assigned_phc_name || 'District Jurisdiction'
                        : 'System-Wide Admin'}
                    </td>
                    <td>{u.employee_id || '—'}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Syndromic Surveillance Stream */}
      {activeTab === 'surveillance' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <ClipboardList size={20} color="var(--accent-teal)" />
                Statewide Syndromic Surveillance Submissions ({allCases.length} Records)
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Complete administrative audit log of ASHA field health case reports across Karnataka
              </p>
            </div>

            {/* Geographic Filtering */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={14} color="var(--accent-teal)" />
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
                  value={selectedDistrictId}
                  onChange={(e) => setSelectedDistrictId(e.target.value)}
                >
                  <option value="">-- All Districts ({districts.length}) --</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {taluks.length > 0 && (
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
                  value={selectedTalukId}
                  onChange={(e) => setSelectedTalukId(e.target.value)}
                >
                  <option value="">-- All Taluks ({taluks.length}) --</option>
                  {taluks.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              )}

              <button className="btn btn-secondary btn-sm" onClick={loadAdminData}>
                <RefreshCw size={13} />
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Case ID</th>
                  <th>Demographics</th>
                  <th>Symptoms Observed</th>
                  <th>Location</th>
                  <th>Water Source</th>
                  <th>Reporter</th>
                  <th>Status</th>
                  <th>Reported At</th>
                </tr>
              </thead>
              <tbody>
                {allCases.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.8rem' }}>#{c.id.slice(0, 8)}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.age_group_display}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.gender_display}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxWidth: '260px' }}>
                        {c.acute_diarrhea && <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Diarrhea</span>}
                        {c.watery_diarrhea_cholera_suspect && <span className="badge badge-critical" style={{ fontSize: '0.7rem' }}>Cholera Suspect</span>}
                        {c.typhoid_fever && <span className="badge badge-high" style={{ fontSize: '0.7rem' }}>Typhoid</span>}
                        {c.jaundice_hepatitis && <span className="badge badge-medium" style={{ fontSize: '0.7rem' }}>Jaundice</span>}
                        {c.dysentery && <span className="badge badge-medium" style={{ fontSize: '0.7rem' }}>Dysentery</span>}
                        {c.severe_vomiting && <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Vomiting</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.village_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {c.block_name ? `${c.block_name}, ` : ''}{c.district_name || 'Karnataka'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem' }}>
                        {c.suspected_water_source_name || <span style={{ color: 'var(--text-muted)' }}>None / Unspecified</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.reported_by_name || 'ASHA Worker'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Onset: {c.onset_date}</div>
                    </td>
                    <td>
                      <span className={`badge ${c.case_status === 'CONFIRMED' ? 'badge-critical' : c.case_status === 'HOSPITALIZED' ? 'badge-high' : 'badge-info'}`}>
                        {c.case_status_display}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(c.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: IoT Sensor Fleet */}
      {activeTab === 'sensors' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Radio size={20} color="var(--accent-teal)" />
              IoT Water Quality Probe Fleet
            </h2>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Water Asset</th>
                  <th>Location</th>
                  <th>Model / Firmware</th>
                  <th>Battery</th>
                  <th>Signal RSSI</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sensorNodes.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{s.device_id}</td>
                    <td>{s.water_source_name}</td>
                    <td>{s.village_name}</td>
                    <td style={{ fontSize: '0.8rem' }}>{s.hardware_model} ({s.firmware_version})</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <BatteryCharging size={14} color="var(--accent-teal)" />
                        <span>{s.battery_percentage ?? '—'}%</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Wifi size={14} color="var(--accent-blue)" />
                        <span>{s.signal_rssi_dbm ?? '—'} dBm</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${s.status === 'ONLINE' ? 'badge-safe' : 'badge-critical'}`}>
                        {s.status_display}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Data Quality & Audit Console */}
      {activeTab === 'data_quality' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon-wrapper teal">
                <Activity size={24} />
              </div>
              <div>
                <div className="stat-value">{dataQuality?.total_records_ingested ?? 0}</div>
                <div className="stat-label">Total Observations Ingested</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-wrapper green">
                <ShieldCheck size={24} />
              </div>
              <div>
                <div className="stat-value">{dataQuality?.data_completeness_percentage ?? 100}%</div>
                <div className="stat-label">Data Completeness Score</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-wrapper blue">
                <Radio size={24} />
              </div>
              <div>
                <div className="stat-value">{dataQuality?.sensor_fleet_health?.fleet_uptime_percentage ?? 100}%</div>
                <div className="stat-label">Sensor Fleet Uptime</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-wrapper coral">
                <AlertCircle size={24} />
              </div>
              <div>
                <div className="stat-value">{dataQuality?.active_quality_issues_count ?? 0}</div>
                <div className="stat-label">Active Audit Issues</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <ShieldCheck size={20} color="var(--accent-teal)" />
                Data Quality Engine Audit Logs
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={handleRunAudit} disabled={isAuditing}>
                <RefreshCw size={14} className={isAuditing ? 'spin' : ''} />
                <span>{isAuditing ? 'Auditing Telemetry...' : 'Run Real-time Audit'}</span>
              </button>
            </div>

            {dataQuality?.recent_audit_issues?.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--status-safe)' }}>
                <CheckCircle2 size={32} style={{ margin: '0 auto 0.5rem' }} />
                <p style={{ fontWeight: 600 }}>All ingested records satisfy physicochemical range and freshness checks.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Entity Type</th>
                      <th>Issue Type</th>
                      <th>Severity</th>
                      <th>Description</th>
                      <th>Recorded At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataQuality?.recent_audit_issues?.map((issue) => (
                      <tr key={issue.id}>
                        <td style={{ fontWeight: 600 }}>{issue.entity_type}</td>
                        <td>{issue.issue_type}</td>
                        <td>
                          <span className={`badge ${issue.severity === 'CRITICAL' ? 'badge-critical' : 'badge-high'}`}>
                            {issue.severity}
                          </span>
                        </td>
                        <td>{issue.description}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(issue.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Provision User Modal */}
      {showCreateUserModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem' }}>
              Provision New User Account
            </h3>

            {userCreateError && (
              <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--status-critical-bg)', color: 'var(--status-critical)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                {userCreateError}
              </div>
            )}

            <form onSubmit={handleCreateUser}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-username">Username *</label>
                  <input
                    id="admin-new-username"
                    className="form-control"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-password">Password *</label>
                  <input
                    id="admin-new-password"
                    type="password"
                    className="form-control"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-firstname">First Name *</label>
                  <input
                    id="admin-new-firstname"
                    className="form-control"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-lastname">Last Name</label>
                  <input
                    id="admin-new-lastname"
                    className="form-control"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-role">System Role *</label>
                  <select
                    id="admin-new-role"
                    className="form-select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as any)}
                    required
                  >
                    <option value="ASHA_WORKER">ASHA Community Worker</option>
                    <option value="HEALTH_OFFICER">Health Officer / Epidemiologist</option>
                    <option value="ADMIN">System Administrator</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-new-email">Email Address</label>
                  <input
                    id="admin-new-email"
                    type="email"
                    className="form-control"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                  />
                </div>
              </div>

              {newRole === 'ASHA_WORKER' && (
                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label" htmlFor="admin-assign-village">Assigned Karnataka Village</label>
                  <select
                    id="admin-assign-village"
                    className="form-select"
                    value={newAssignedVillage}
                    onChange={(e) => setNewAssignedVillage(e.target.value)}
                  >
                    <option value="">-- Unassigned (Multi-village) --</option>
                    {villages.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.district_name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newRole === 'HEALTH_OFFICER' && (
                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label" htmlFor="admin-assign-phc">Assigned Health Facility / PHC</label>
                  <select
                    id="admin-assign-phc"
                    className="form-select"
                    value={newAssignedPhc}
                    onChange={(e) => setNewAssignedPhc(e.target.value)}
                  >
                    <option value="">-- District Headquarters / All Facilities --</option>
                    {phcs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.district_name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateUserModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
