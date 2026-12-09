import React, { useEffect, useState } from 'react';
import {
  surveillanceApi,
  alertsApi,
  weatherApi,
  locationsApi,
  dataQualityApi
} from '../../services/api';
import type {
  District,
  Block,
  Village,
  EarlyWarningAlert,
  HealthCaseReport,
  WeatherData,
  DataQualitySummary,
  CaseStatus
} from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  CloudSun,
  ShieldCheck,
  CheckCircle,
  RefreshCw,
  Clock,
  Eye,
  Check,
  MapPin,
  ClipboardList,
  UserCheck,
  FileText,
  Droplet
} from 'lucide-react';

const COLORS = ['#0d9488', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export const HealthOfficerDashboard: React.FC = () => {
  // Cascading Location Hierarchy State
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [taluks, setTaluks] = useState<Block[]>([]);
  const [selectedTalukId, setSelectedTalukId] = useState<string>('');
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedVillageId, setSelectedVillageId] = useState<string>('');

  // Surveillance & Analytics State
  const [recentCases, setRecentCases] = useState<HealthCaseReport[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [activeAlerts, setActiveAlerts] = useState<EarlyWarningAlert[]>([]);
  const [liveWeather, setLiveWeather] = useState<WeatherData | null>(null);
  const [dataQuality, setDataQuality] = useState<DataQualitySummary | null>(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(false);
  const [isLiveRefreshing, setIsLiveRefreshing] = useState<boolean>(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>(new Date().toLocaleTimeString());

  // Review Case Modal State
  const [inspectingCase, setInspectingCase] = useState<HealthCaseReport | null>(null);
  const [newCaseStatus, setNewCaseStatus] = useState<CaseStatus>('SUSPECTED');
  const [caseReviewNotes, setCaseReviewNotes] = useState<string>('');
  const [isUpdatingCase, setIsUpdatingCase] = useState<boolean>(false);

  // Resolve Alert Modal State
  const [resolvingAlert, setResolvingAlert] = useState<EarlyWarningAlert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isActionPending, setIsActionPending] = useState<boolean>(false);

  // 1. Initial Load: Districts and Baseline Feed
  useEffect(() => {
    const initData = async () => {
      try {
        const [dList, quality] = await Promise.all([
          locationsApi.getDistricts({ state_code: 'KA' }),
          dataQualityApi.getSummary(),
        ]);
        setDistricts(dList);
        setDataQuality(quality);
      } catch (err) {
        console.error('Failed to load initial officer data:', err);
      }
    };
    initData();
  }, []);

  // 2. Load Taluks when District changes
  useEffect(() => {
    const loadTaluks = async () => {
      if (!selectedDistrictId) {
        setTaluks([]);
        setSelectedTalukId('');
        setVillages([]);
        setSelectedVillageId('');
        return;
      }
      try {
        const bList = await locationsApi.getBlocks({ district_id: selectedDistrictId });
        setTaluks(bList);
        setSelectedTalukId('');
      } catch (err) {
        console.error('Failed to load taluks:', err);
      }
    };
    loadTaluks();
  }, [selectedDistrictId]);

  // 3. Load Villages when Taluk changes
  useEffect(() => {
    const loadVillages = async () => {
      try {
        const vList = await locationsApi.getVillages({
          state_code: 'KA',
          district_id: selectedDistrictId || undefined,
          block_id: selectedTalukId || undefined,
        });
        setVillages(vList);
        if (vList.length > 0 && selectedTalukId) {
          setSelectedVillageId(vList[0].id);
          fetchLiveWeather(vList[0].id);
        } else if (!selectedTalukId) {
          setSelectedVillageId('');
          if (vList.length > 0) fetchLiveWeather(vList[0].id);
        }
      } catch (err) {
        console.error('Failed to load villages for officer:', err);
      }
    };
    loadVillages();
  }, [selectedDistrictId, selectedTalukId]);

  // 4. Fetch Cases and Analytics (Filtered by current selection)
  const fetchSurveillanceStream = async (silent: boolean = false) => {
    if (!silent) setIsLiveRefreshing(true);
    try {
      const [caseList, analytics, alerts] = await Promise.all([
        surveillanceApi.getCases({
          district_id: selectedDistrictId || undefined,
          block_id: selectedTalukId || undefined,
          village_id: selectedVillageId || undefined,
        }),
        surveillanceApi.getAnalytics(
          30,
          selectedVillageId || undefined,
          selectedDistrictId || undefined,
          selectedTalukId || undefined,
          'KA'
        ),
        alertsApi.getAlerts({ active_only: true }),
      ]);

      setRecentCases(caseList);
      setAnalyticsData(analytics);
      setActiveAlerts(alerts);
      setLastUpdatedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Failed to refresh surveillance feed:', err);
    } finally {
      if (!silent) setIsLiveRefreshing(false);
    }
  };

  // Re-fetch when location filters change
  useEffect(() => {
    fetchSurveillanceStream(false);
  }, [selectedDistrictId, selectedTalukId, selectedVillageId]);

  // 5. Fast Near-Real-Time Polling (every 12 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchSurveillanceStream(true);
    }, 12000);
    return () => clearInterval(interval);
  }, [selectedDistrictId, selectedTalukId, selectedVillageId]);

  const fetchLiveWeather = async (vId: string) => {
    if (!vId) return;
    setIsWeatherLoading(true);
    try {
      const wData = await weatherApi.getLiveWeather(vId);
      setLiveWeather(wData);
    } catch (err) {
      console.error('Failed to fetch live weather:', err);
    } finally {
      setIsWeatherLoading(false);
    }
  };

  const handleVillageChange = (vId: string) => {
    setSelectedVillageId(vId);
    if (vId) fetchLiveWeather(vId);
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      await alertsApi.acknowledgeAlert(alertId);
      await fetchSurveillanceStream(false);
    } catch (err) {
      console.error('Acknowledge failed:', err);
    }
  };

  const handleResolveAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingAlert || !resolutionNotes) return;

    setIsActionPending(true);
    try {
      await alertsApi.resolveAlert(resolvingAlert.id, resolutionNotes);
      setResolvingAlert(null);
      setResolutionNotes('');
      await fetchSurveillanceStream(false);
    } catch (err) {
      console.error('Resolution failed:', err);
    } finally {
      setIsActionPending(false);
    }
  };

  // Handle Case Status Update / Clinical Action
  const handleOpenCaseReview = (c: HealthCaseReport) => {
    setInspectingCase(c);
    setNewCaseStatus(c.case_status);
    setCaseReviewNotes('');
  };

  const handleUpdateCaseStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingCase) return;

    setIsUpdatingCase(true);
    try {
      await surveillanceApi.updateCaseStatus(inspectingCase.id, {
        case_status: newCaseStatus,
        treatment_notes: caseReviewNotes,
      });
      setInspectingCase(null);
      await fetchSurveillanceStream(false);
    } catch (err) {
      console.error('Failed to update case status:', err);
    } finally {
      setIsUpdatingCase(false);
    }
  };

  // Prepare chart data
  const symptomChartData = analyticsData?.symptoms
    ? [
        { name: 'Acute Diarrhea', count: analyticsData.symptoms.acute_diarrhea },
        { name: 'Cholera Suspect', count: analyticsData.symptoms.cholera_suspect },
        { name: 'Typhoid Fever', count: analyticsData.symptoms.typhoid },
        { name: 'Jaundice / Hep', count: analyticsData.symptoms.jaundice },
        { name: 'Dysentery', count: analyticsData.symptoms.dysentery },
        { name: 'Severe Vomiting', count: analyticsData.symptoms.severe_vomiting },
      ]
    : [];

  const ageChartData = analyticsData?.age_distribution
    ? analyticsData.age_distribution.map((item: any) => ({
        name: item.age_group === '0_4' ? '0–4 yrs' : item.age_group === '5_14' ? '5–14 yrs' : item.age_group === '15_49' ? '15–49 yrs' : '50+ yrs',
        value: item.count,
      }))
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Header with Live Feed Indicator & Cascading Location Filter */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Health Officer Epidemiological Command</h1>
              <span className="badge badge-info" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                <Activity size={12} className="spin-slow" />
                Live Surveillance Stream
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '2px' }}>
              Real-time syndromic submissions from ASHA workers across Karnataka, live Open-Meteo weather feed, and early warning triage
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Last synced: <strong>{lastUpdatedTime}</strong> (Auto-refresh: 12s)
            </span>
            <button className="btn btn-secondary btn-sm" onClick={() => fetchSurveillanceStream(false)} disabled={isLiveRefreshing}>
              <RefreshCw size={14} className={isLiveRefreshing ? 'spin' : ''} />
              <span>{isLiveRefreshing ? 'Syncing...' : 'Sync Feed'}</span>
            </button>
          </div>
        </div>

        {/* Cascading Karnataka Location Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <MapPin size={16} color="var(--accent-teal)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>District:</span>
            <select
              className="form-select"
              style={{ minWidth: '160px', padding: '4px 10px', fontSize: '0.85rem' }}
              value={selectedDistrictId}
              onChange={(e) => setSelectedDistrictId(e.target.value)}
            >
              <option value="">-- All Karnataka ({districts.length}) --</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.blocks_count} Taluks)
                </option>
              ))}
            </select>
          </div>

          {taluks.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Taluk / Block:</span>
              <select
                className="form-select"
                style={{ minWidth: '150px', padding: '4px 10px', fontSize: '0.85rem' }}
                value={selectedTalukId}
                onChange={(e) => setSelectedTalukId(e.target.value)}
              >
                <option value="">-- All Taluks ({taluks.length}) --</option>
                {taluks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.villages_count} Villages)
                  </option>
                ))}
              </select>
            </div>
          )}

          {villages.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Focus Village:</span>
              <select
                className="form-select"
                style={{ minWidth: '180px', padding: '4px 10px', fontSize: '0.85rem' }}
                value={selectedVillageId}
                onChange={(e) => handleVillageChange(e.target.value)}
              >
                <option value="">-- All Villages ({villages.length}) --</option>
                {villages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.district_name})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper teal">
            <Activity size={24} />
          </div>
          <div>
            <div className="stat-value">{analyticsData?.total_cases ?? recentCases.length}</div>
            <div className="stat-label">Total Syndromic Reports</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper coral">
            <AlertTriangle size={24} />
          </div>
          <div>
            <div className="stat-value">{activeAlerts.length}</div>
            <div className="stat-label">Active Early Warnings</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <CloudSun size={24} />
          </div>
          <div>
            <div className="stat-value">
              {liveWeather?.current?.precipitation_mm ?? '0.0'} <span style={{ fontSize: '0.9rem' }}>mm</span>
            </div>
            <div className="stat-label">Live Open-Meteo Rain</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <ShieldCheck size={24} />
          </div>
          <div>
            <div className="stat-value">
              {dataQuality?.data_completeness_percentage ?? 100}%
            </div>
            <div className="stat-label">Data Completeness</div>
          </div>
        </div>
      </div>

      {/* CRITICAL SYNDROMIC SURVEILLANCE FEED: Officer Live Review Table */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={20} color="var(--accent-teal)" />
            <h2 className="card-title">
              Recent Syndromic Case Submissions ({recentCases.length} Active Records)
            </h2>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Live Stream from ASHA Community Field Workers
          </span>
        </div>

        {recentCases.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
            <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>No syndromic cases reported yet in this geographic area.</p>
            <p style={{ fontSize: '0.8rem', marginTop: '4px' }}>
              When an ASHA worker submits a patient observation, it will instantly appear in this feed.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Case ID</th>
                  <th>Patient Demographics</th>
                  <th>Observed Symptoms</th>
                  <th>Geographic Location</th>
                  <th>Suspected Water Source</th>
                  <th>Severity & Dehydration</th>
                  <th>Reported By / Timestamp</th>
                  <th>Status</th>
                  <th>Officer Action</th>
                </tr>
              </thead>
              <tbody>
                {recentCases.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-teal)' }}>
                      #{c.id.slice(0, 8)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{c.age_group_display}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gender: {c.gender_display}</div>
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
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{c.village_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {c.block_name ? `${c.block_name}, ` : ''}{c.district_name || 'Karnataka'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem' }}>
                        {c.suspected_water_source_name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Droplet size={13} color="var(--accent-blue)" />
                            <span>{c.suspected_water_source_name}</span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>None / Unspecified</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{c.dehydration_level_display}</div>
                      <span className={`badge ${c.severity === 'CRITICAL' ? 'badge-critical' : c.severity === 'SEVERE' ? 'badge-high' : 'badge-info'}`} style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                        {c.severity_display}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
                        <UserCheck size={13} color="var(--accent-teal)" />
                        <span>{c.reported_by_name || 'ASHA Worker'}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Onset: {c.onset_date} • {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${c.case_status === 'CONFIRMED' ? 'badge-critical' : c.case_status === 'HOSPITALIZED' ? 'badge-high' : c.case_status === 'RECOVERED' ? 'badge-safe' : 'badge-info'}`}>
                        {c.case_status_display}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenCaseReview(c)}
                        title="Review Case & Clinical Notes"
                        style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                      >
                        <FileText size={13} />
                        <span>Review</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Grid: Charts & Live Weather Feed */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        {/* Left: Disease Analytics Charts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Activity size={18} color="var(--accent-teal)" />
                Syndromic Symptoms Breakdown (Last 30 Days)
              </h2>
            </div>
            <div style={{ height: '260px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={symptomChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} angle={-15} textAnchor="end" />
                  <YAxis stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" fill="var(--accent-teal)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Clock size={18} color="var(--accent-blue)" />
                Age Bracket Vulnerability Distribution
              </h2>
            </div>
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ageChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {ageChartData.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Live Open-Meteo Meteorological Feed */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <CloudSun size={18} color="var(--accent-cyan)" />
              Live Open-Meteo Feed
            </h2>
            <span className="badge badge-info">Real API</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Real-time meteorological indicators for <strong>{liveWeather?.village_name || 'Selected Village'}</strong>
          </p>

          {isWeatherLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Querying Open-Meteo API...</p>
            </div>
          ) : liveWeather?.current ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                  {liveWeather.current.temperature_c}°C
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Relative Humidity: {liveWeather.current.relative_humidity_percent}%
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Precipitation</div>
                  <div style={{ fontWeight: 700 }}>{liveWeather.current.precipitation_mm} mm</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Wind Speed</div>
                  <div style={{ fontWeight: 700 }}>{liveWeather.current.wind_speed_kmh ?? 0} km/h</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Surface Pressure</div>
                  <div style={{ fontWeight: 700 }}>{liveWeather.current.surface_pressure_hpa} hPa</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Soil Moisture</div>
                  <div style={{ fontWeight: 700 }}>{liveWeather.current.soil_moisture_m3_m3 ?? 'N/A'} m³/m³</div>
                </div>
              </div>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                GPS: {liveWeather.coordinates.latitude}, {liveWeather.coordinates.longitude} • Source: Open-Meteo
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Select a village with coordinates to query live weather.</p>
          )}
        </div>
      </div>

      {/* Early Warning Alerts Triage Section */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <AlertTriangle size={20} color="var(--status-critical)" />
            Active Early Warning Alerts & Incident Triage ({activeAlerts.length})
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Rule-Based Threshold Exceedances & Outbreak Triggers
          </span>
        </div>

        {activeAlerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--status-safe)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={32} />
            <p style={{ fontWeight: 600 }}>No active early warning alerts across monitored rural sectors.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Alert Title & Description</th>
                  <th>Affected Village</th>
                  <th>Water Asset</th>
                  <th>Status</th>
                  <th>Reported At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {activeAlerts.map((alert) => (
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
                    </td>
                    <td>{alert.village_name}</td>
                    <td>{alert.water_source_name || 'General Catchment'}</td>
                    <td>
                      <span className={`badge ${alert.status === 'ACTIVE' ? 'badge-critical' : 'badge-info'}`}>
                        {alert.status_display}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(alert.created_at).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {alert.status === 'ACTIVE' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleAcknowledgeAlert(alert.id)}
                            title="Acknowledge Receipt"
                          >
                            <Eye size={14} />
                            <span>Ack</span>
                          </button>
                        )}
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => setResolvingAlert(alert)}
                          title="Resolve & Dispatch Remediation"
                        >
                          <Check size={14} />
                          <span>Resolve</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Case Detail & Status Update Modal */}
      {inspectingCase && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Review Syndromic Report #{inspectingCase.id.slice(0, 8)}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Reported by <strong>{inspectingCase.reported_by_name || 'ASHA Worker'}</strong> on {new Date(inspectingCase.created_at).toLocaleString()}
                </p>
              </div>
              <span className={`badge ${inspectingCase.case_status === 'CONFIRMED' ? 'badge-critical' : 'badge-info'}`}>
                {inspectingCase.case_status_display}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Location Breadcrumb</div>
                <div style={{ fontWeight: 700, marginTop: '2px' }}>
                  {inspectingCase.village_name}, {inspectingCase.block_name ? `${inspectingCase.block_name}, ` : ''}{inspectingCase.district_name || 'Karnataka'}
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Demographics & Onset</div>
                <div style={{ fontWeight: 700, marginTop: '2px' }}>
                  {inspectingCase.age_group_display} ({inspectingCase.gender_display}) • Onset: {inspectingCase.onset_date}
                </div>
              </div>
            </div>

            {/* Suspected Water Asset */}
            <div style={{ marginBottom: '1.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Suspected Drinking Water Source</div>
              <div style={{ fontWeight: 600, marginTop: '2px', color: inspectingCase.suspected_water_source_name ? 'var(--accent-blue)' : 'var(--text-muted)' }}>
                {inspectingCase.suspected_water_source_name || 'None / Unspecified'}
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}>
                Symptoms Presented:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {inspectingCase.acute_diarrhea && <span className="badge badge-info">Acute Watery Diarrhea</span>}
                {inspectingCase.watery_diarrhea_cholera_suspect && <span className="badge badge-critical">Cholera Suspect (Rice-water)</span>}
                {inspectingCase.typhoid_fever && <span className="badge badge-high">Typhoid Fever</span>}
                {inspectingCase.jaundice_hepatitis && <span className="badge badge-medium">Jaundice / Hepatitis</span>}
                {inspectingCase.dysentery && <span className="badge badge-medium">Dysentery</span>}
                {inspectingCase.severe_vomiting && <span className="badge badge-info">Severe Vomiting</span>}
              </div>
            </div>

            {inspectingCase.treatment_notes && (
              <div style={{ marginBottom: '1.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Field Treatment & Notes History</div>
                <div style={{ whiteSpace: 'pre-wrap', marginTop: '4px', fontSize: '0.8rem' }}>{inspectingCase.treatment_notes}</div>
              </div>
            )}

            <form onSubmit={handleUpdateCaseStatus}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" htmlFor="officer-case-status">Update Epidemiological Status *</label>
                <select
                  id="officer-case-status"
                  className="form-select"
                  value={newCaseStatus}
                  onChange={(e) => setNewCaseStatus(e.target.value as CaseStatus)}
                  required
                >
                  <option value="SUSPECTED">Suspected Syndromic Case</option>
                  <option value="CONFIRMED">Lab-Confirmed Case</option>
                  <option value="HOSPITALIZED">Admitted to Hospital / PHC</option>
                  <option value="RECOVERED">Recovered / Case Closed</option>
                  <option value="DECEASED">Deceased</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="officer-review-notes">Clinical Investigation / Officer Action Notes</label>
                <textarea
                  id="officer-review-notes"
                  className="form-control"
                  rows={3}
                  value={caseReviewNotes}
                  onChange={(e) => setCaseReviewNotes(e.target.value)}
                  placeholder="Record officer review: Rapid response team dispatched, stool sample sent to lab, secondary contacts screened..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setInspectingCase(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isUpdatingCase}
                >
                  {isUpdatingCase ? 'Updating...' : 'Save Case Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Alert Modal */}
      {resolvingAlert && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              Resolve Early Warning Alert
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {resolvingAlert.title} — {resolvingAlert.village_name}
            </p>

            <form onSubmit={handleResolveAlert}>
              <div className="form-group">
                <label className="form-label" htmlFor="officer-resolution-notes">Remediation Action & Resolution Notes *</label>
                <textarea
                  id="officer-resolution-notes"
                  className="form-control"
                  rows={4}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Detail actions taken: Rapid response team dispatched, source chlorinated, ORS depot set up..."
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
                  {isActionPending ? 'Resolving...' : 'Confirm Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
