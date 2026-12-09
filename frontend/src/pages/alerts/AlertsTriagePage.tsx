import React, { useEffect, useState } from 'react';
import { alertsApi, locationsApi } from '../../services/api';
import type { EarlyWarningAlert, Village } from '../../types';
import {
  AlertTriangle,
  Filter,
  RefreshCw,
  Check,
  Eye,
  CheckCircle2,
  MapPin
} from 'lucide-react';

export const AlertsTriagePage: React.FC = () => {
  const [alerts, setAlerts] = useState<EarlyWarningAlert[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Resolution modal
  const [resolvingAlert, setResolvingAlert] = useState<EarlyWarningAlert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isActionPending, setIsActionPending] = useState<boolean>(false);

  const loadAlerts = async () => {
    try {
      const [aList, vList] = await Promise.all([
        alertsApi.getAlerts({
          village_id: selectedVillage || undefined,
          severity: selectedSeverity || undefined,
          status: selectedStatus || undefined,
        }),
        locationsApi.getVillages(),
      ]);
      setAlerts(aList);
      setVillages(vList);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [selectedVillage, selectedSeverity, selectedStatus]);

  const handleAcknowledge = async (id: string) => {
    try {
      await alertsApi.acknowledgeAlert(id);
      await loadAlerts();
    } catch (err) {
      console.error('Ack error:', err);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingAlert || !resolutionNotes) return;
    setIsActionPending(true);
    try {
      await alertsApi.resolveAlert(resolvingAlert.id, resolutionNotes);
      setResolvingAlert(null);
      setResolutionNotes('');
      await loadAlerts();
    } catch (err) {
      console.error('Resolve error:', err);
    } finally {
      setIsActionPending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Bar */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={22} color="var(--status-critical)" />
            Early Warning Incident Triage Console
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Review, acknowledge, and resolve deterministic water-borne outbreak and contamination hazard warnings
          </p>
        </div>

        <button className="btn btn-secondary btn-sm" onClick={loadAlerts}>
          <RefreshCw size={14} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="card" style={{ padding: '1rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} color="var(--text-muted)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Filter By:</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label className="form-label" htmlFor="alert-village-filter" style={{ margin: 0, fontSize: '0.8rem' }}>Village:</label>
            <select
              id="alert-village-filter"
              className="form-select"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '0.85rem' }}
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
            >
              <option value="">-- All Villages --</option>
              {villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.district_name})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label className="form-label" htmlFor="alert-severity-filter" style={{ margin: 0, fontSize: '0.8rem' }}>Severity:</label>
            <select
              id="alert-severity-filter"
              className="form-select"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '0.85rem' }}
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
            >
              <option value="">-- All Severities --</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label className="form-label" htmlFor="alert-status-filter" style={{ margin: 0, fontSize: '0.8rem' }}>Status:</label>
            <select
              id="alert-status-filter"
              className="form-select"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '0.85rem' }}
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="">-- All Statuses --</option>
              <option value="ACTIVE">Active</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="card">
        {alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--status-safe)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={36} />
            <p style={{ fontWeight: 600 }}>No early warning incidents match the selected filter criteria.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Incident Details</th>
                  <th>Village & Water Asset</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                  <th>Action / Remediator</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert) => (
                  <tr key={alert.id}>
                    <td>
                      <span className={`badge ${alert.severity === 'CRITICAL' ? 'badge-critical' : alert.severity === 'HIGH' ? 'badge-high' : 'badge-medium'}`}>
                        {alert.severity_display}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{alert.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {alert.description}
                      </div>
                      {alert.resolution_notes && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--status-safe)', marginTop: '4px', fontStyle: 'italic' }}>
                          ✓ Remediation: {alert.resolution_notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={13} color="var(--text-muted)" />
                        <span>{alert.village_name}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Asset: {alert.water_source_name || 'General Sector'}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${alert.status === 'ACTIVE' ? 'badge-critical' : alert.status === 'ACKNOWLEDGED' ? 'badge-info' : 'badge-safe'}`}>
                        {alert.status_display}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(alert.created_at).toLocaleString()}
                    </td>
                    <td>
                      {alert.status === 'RESOLVED' ? (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Resolved by {alert.resolved_by_name || 'Officer'}
                        </span>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {alert.status === 'ACTIVE' && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleAcknowledge(alert.id)}
                            >
                              <Eye size={13} />
                              <span>Ack</span>
                            </button>
                          )}
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => setResolvingAlert(alert)}
                          >
                            <Check size={13} />
                            <span>Resolve</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Resolution Modal */}
      {resolvingAlert && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              Resolve Incident Early Warning
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {resolvingAlert.title} — {resolvingAlert.village_name}
            </p>

            <form onSubmit={handleResolve}>
              <div className="form-group">
                <label className="form-label" htmlFor="triage-resolution-notes">Remediation Action & Public Health Notes *</label>
                <textarea
                  id="triage-resolution-notes"
                  className="form-control"
                  rows={4}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Record intervention: Chlorination completed, emergency tanker arranged, ORS distribution..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setResolvingAlert(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isActionPending || !resolutionNotes}
                >
                  {isActionPending ? 'Submitting...' : 'Confirm Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
