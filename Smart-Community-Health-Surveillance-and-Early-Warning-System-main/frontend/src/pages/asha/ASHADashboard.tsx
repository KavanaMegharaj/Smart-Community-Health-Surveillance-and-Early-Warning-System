import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  locationsApi,
  surveillanceApi,
  waterApi
} from '../../services/api';
import type {
  District,
  Block,
  Village,
  WaterSource,
  HealthCaseReport,
  AgeGroup,
  DehydrationLevel,
  CaseSeverity
} from '../../types';
import {
  PlusCircle,
  Droplet,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  MapPin,
  Search
} from 'lucide-react';

export const ASHADashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'case_entry' | 'water_test' | 'my_reports'>('case_entry');

  // Geographic Cascading Hierarchy
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [taluks, setTaluks] = useState<Block[]>([]);
  const [selectedTaluk, setSelectedTaluk] = useState<string>('');
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [villageSearch, setVillageSearch] = useState<string>('');

  // Water Quality / Water Sources State
  const [waterSources, setWaterSources] = useState<WaterSource[]>([]);
  const [isWaterLoading, setIsWaterLoading] = useState<boolean>(false);

  // My Cases State
  const [myCases, setMyCases] = useState<HealthCaseReport[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Syndromic Case Form State
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('0_4');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('FEMALE');
  const [acuteDiarrhea, setAcuteDiarrhea] = useState<boolean>(true);
  const [choleraSuspect, setCholeraSuspect] = useState<boolean>(false);
  const [typhoidFever, setTyphoidFever] = useState<boolean>(false);
  const [jaundice, setJaundice] = useState<boolean>(false);
  const [dysentery, setDysentery] = useState<boolean>(false);
  const [severeVomiting, setSevereVomiting] = useState<boolean>(false);
  const [dehydration, setDehydration] = useState<DehydrationLevel>('MILD');
  const [suspectedWaterSource, setSuspectedWaterSource] = useState<string>('');
  const [onsetDate, setOnsetDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [severity, setSeverity] = useState<CaseSeverity>('MODERATE');
  const [treatmentNotes, setTreatmentNotes] = useState<string>('ORS and Zinc sachet supplied. Patient advised to boil drinking water.');
  const [gpsCoords, setGpsCoords] = useState<{ lat?: number; lng?: number }>({});

  // Water Test Form State
  const [testWaterSource, setTestWaterSource] = useState<string>('');
  const [testPh, setTestPh] = useState<string>('7.0');
  const [testTurbidity, setTestTurbidity] = useState<string>('2.5');
  const [coliformPositive, setColiformPositive] = useState<boolean>(false);
  const [h2sVialPositive, setH2sVialPositive] = useState<boolean>(false);
  const [waterNotes, setWaterNotes] = useState<string>('Field test kit inspection (H2S vial paper strip & pH comparator)');

  // 1. Initial Load: Districts and My Cases
  useEffect(() => {
    const initLocationData = async () => {
      try {
        const [dList, cList] = await Promise.all([
          locationsApi.getDistricts({ state_code: 'KA' }),
          surveillanceApi.getCases({ mine: true }),
        ]);
        setDistricts(dList);
        setMyCases(cList);

        if (dList.length > 0) {
          // Default to first district (or Chitradurga / Raichur if found)
          const defaultDist = dList.find((d) => d.name === 'Chitradurga') || dList[0];
          setSelectedDistrict(defaultDist.id);
        }
      } catch (err) {
        console.error('Failed to load initial ASHA data:', err);
      }
    };
    initLocationData();
  }, []);

  // 2. When Selected District Changes -> Load Taluks
  useEffect(() => {
    const loadTaluksForDistrict = async () => {
      if (!selectedDistrict) {
        setTaluks([]);
        setSelectedTaluk('');
        setVillages([]);
        setSelectedVillage('');
        return;
      }
      try {
        const bList = await locationsApi.getBlocks({ district_id: selectedDistrict });
        setTaluks(bList);
        if (bList.length > 0) {
          setSelectedTaluk(bList[0].id);
        } else {
          setSelectedTaluk('');
          setVillages([]);
          setSelectedVillage('');
        }
      } catch (err) {
        console.error('Failed to load taluks for ASHA:', err);
      }
    };
    loadTaluksForDistrict();
  }, [selectedDistrict]);

  // 3. When Selected Taluk Changes -> Load Villages
  useEffect(() => {
    const loadVillagesForTaluk = async () => {
      if (!selectedTaluk) {
        setVillages([]);
        setSelectedVillage('');
        return;
      }
      try {
        const vList = await locationsApi.getVillages({ block_id: selectedTaluk });
        setVillages(vList);
        if (vList.length > 0) {
          setSelectedVillage(vList[0].id);
        } else {
          setSelectedVillage('');
        }
      } catch (err) {
        console.error('Failed to load villages for ASHA:', err);
      }
    };
    loadVillagesForTaluk();
  }, [selectedTaluk]);

  // 4. Load Water Sources for selected village
  useEffect(() => {
    const loadVillageWaterSources = async () => {
      if (!selectedVillage) {
        setWaterSources([]);
        setSuspectedWaterSource('');
        setTestWaterSource('');
        return;
      }
      setIsWaterLoading(true);
      try {
        const wsList = await waterApi.getSources({ village_id: selectedVillage });
        setWaterSources(wsList);
        if (wsList.length > 0) {
          setSuspectedWaterSource(wsList[0].id);
          setTestWaterSource(wsList[0].id);
        } else {
          setSuspectedWaterSource('');
          setTestWaterSource('');
        }
      } catch (err) {
        console.error('Failed to load village water sources:', err);
      } finally {
        setIsWaterLoading(false);
      }
    };
    loadVillageWaterSources();
  }, [selectedVillage]);

  const filteredVillages = villages.filter(
    (v) =>
      v.name.toLowerCase().includes(villageSearch.toLowerCase()) ||
      (v.census_village_code && v.census_village_code.includes(villageSearch))
  );

  const handleCaptureGps = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords({
            lat: parseFloat(pos.coords.latitude.toFixed(6)),
            lng: parseFloat(pos.coords.longitude.toFixed(6)),
          });
          setSuccessMessage('GPS coordinates successfully tagged from mobile device sensor.');
          setTimeout(() => setSuccessMessage(null), 4000);
        },
        () => {
          setErrorMessage('Unable to retrieve device GPS. Location defaults to verified village centroid.');
          setTimeout(() => setErrorMessage(null), 4000);
        }
      );
    }
  };

  const handleSubmitCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVillage) {
      setErrorMessage('Please select a valid Karnataka reporting village.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const payload: Partial<HealthCaseReport> = {
        age_group: ageGroup,
        gender,
        village: selectedVillage,
        acute_diarrhea: acuteDiarrhea,
        watery_diarrhea_cholera_suspect: choleraSuspect,
        typhoid_fever: typhoidFever,
        jaundice_hepatitis: jaundice,
        dysentery,
        severe_vomiting: severeVomiting,
        dehydration_level: dehydration,
        suspected_water_source: suspectedWaterSource || undefined,
        onset_date: onsetDate,
        severity,
        case_status: 'SUSPECTED',
        treatment_notes: treatmentNotes,
        latitude: gpsCoords.lat,
        longitude: gpsCoords.lng,
      };

      const newCase = await surveillanceApi.createCase(payload);
      setSuccessMessage(`Syndromic Case #${newCase.id.slice(0, 8)} successfully submitted to surveillance stream for ${newCase.village_name} (${newCase.district_name}). Health Officers notified.`);
      setCholeraSuspect(false);
      setTyphoidFever(false);
      setJaundice(false);
      setDysentery(false);
      
      // Refresh my submissions list
      const updatedList = await surveillanceApi.getCases({ mine: true });
      setMyCases(updatedList);
      setActiveTab('my_reports');
    } catch (err: any) {
      console.error('Submission failed:', err);
      setErrorMessage(err.response?.data?.error || 'Failed to submit health report. Please check parameters.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitWaterTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testWaterSource) {
      setErrorMessage('Please select a registered water source to log field test.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const payload = {
        water_source: testWaterSource,
        sample_timestamp: new Date().toISOString(),
        test_method: 'FIELD_TEST_KIT',
        ph: parseFloat(testPh),
        turbidity_ntu: parseFloat(testTurbidity),
        coliform_present: coliformPositive,
        h2s_vial_positive: h2sVialPositive,
        notes: waterNotes,
      };

      await waterApi.createMeasurement(payload as any);
      setSuccessMessage('Water quality test result logged and persisted in database. Early warning evaluation triggered.');
      setTimeout(() => setSuccessMessage(null), 5000);
      setColiformPositive(false);
      setH2sVialPositive(false);
    } catch (err: any) {
      console.error('Water test log failed:', err);
      setErrorMessage(err.response?.data?.error || 'Failed to log water measurement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Header & Role Information */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>ASHA Community Field Command</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Logged in as <strong>{user?.first_name} {user?.last_name} ({user?.username})</strong> • Karnataka Syndromic Surveillance & Water Safety Portal
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className={`btn ${activeTab === 'case_entry' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('case_entry')}
          >
            <PlusCircle size={16} />
            <span>Report Patient Case</span>
          </button>
          <button
            className={`btn ${activeTab === 'water_test' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('water_test')}
          >
            <Droplet size={16} />
            <span>Log Field Water Test</span>
          </button>
          <button
            className={`btn ${activeTab === 'my_reports' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('my_reports')}
          >
            <ClipboardList size={16} />
            <span>My Submissions ({myCases.length})</span>
          </button>
        </div>
      </div>

      {/* Shared Geographic Hierarchy Bar (Karnataka -> District -> Taluk -> Village) */}
      <div className="card" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          <MapPin size={16} color="var(--accent-teal)" />
          <span>Active Field Jurisdiction (Karnataka State)</span>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label" htmlFor="asha-shared-district">District *</label>
            <select
              id="asha-shared-district"
              className="form-select"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              required
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.blocks_count} Taluks)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="asha-shared-taluk">Taluk / Sub-District *</label>
            <select
              id="asha-shared-taluk"
              className="form-select"
              value={selectedTaluk}
              onChange={(e) => setSelectedTaluk(e.target.value)}
              required
              disabled={taluks.length === 0}
            >
              {taluks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.villages_count} Villages)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <label className="form-label" htmlFor="asha-shared-village" style={{ marginBottom: 0 }}>
                Village / Settlement ({filteredVillages.length} available) *
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Search size={12} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search village..."
                  className="form-control"
                  style={{ width: '130px', padding: '2px 6px', fontSize: '0.75rem' }}
                  value={villageSearch}
                  onChange={(e) => setVillageSearch(e.target.value)}
                />
              </div>
            </div>
            <select
              id="asha-shared-village"
              className="form-select"
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              required
              disabled={villages.length === 0}
            >
              {filteredVillages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} {v.census_village_code ? `[Code: ${v.census_village_code}]` : ''} (Pop: {v.population.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div style={{ padding: '1rem', background: 'var(--status-safe-bg)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-md)', color: 'var(--status-safe)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div style={{ padding: '1rem', background: 'var(--status-critical-bg)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--radius-md)', color: 'var(--status-critical)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: Syndromic Case Reporting */}
      {activeTab === 'case_entry' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <PlusCircle size={20} color="var(--accent-teal)" />
              Privacy-Conscious Syndromic Case Report
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Age Brackets Only — Zero PII
            </span>
          </div>

          <form onSubmit={handleSubmitCase}>
            {/* Demographics & Clinical Presentation */}
            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-age">Age Bracket *</label>
                <select
                  id="asha-case-age"
                  className="form-select"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                  required
                >
                  <option value="0_4">0–4 years (Infant / Under-5)</option>
                  <option value="5_14">5–14 years (Child / Adolescent)</option>
                  <option value="15_49">15–49 years (Adult)</option>
                  <option value="50_PLUS">50+ years (Elderly)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-gender">Gender *</label>
                <select
                  id="asha-case-gender"
                  className="form-select"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  required
                >
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-onset">Symptom Onset Date *</label>
                <input
                  id="asha-case-onset"
                  type="date"
                  className="form-control"
                  value={onsetDate}
                  onChange={(e) => setOnsetDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>

            {/* Syndromic Symptoms Checklist */}
            <div style={{ marginTop: '1.25rem', marginBottom: '1.25rem' }}>
              <label className="form-label">Clinical Presentation & Symptoms Observed *</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem', marginTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={acuteDiarrhea}
                    onChange={(e) => setAcuteDiarrhea(e.target.checked)}
                  />
                  <span>Acute Watery Diarrhea (&gt;3 stools/day)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: choleraSuspect ? '1px solid var(--status-critical)' : '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={choleraSuspect}
                    onChange={(e) => setCholeraSuspect(e.target.checked)}
                  />
                  <span style={{ color: choleraSuspect ? 'var(--status-critical)' : 'inherit', fontWeight: choleraSuspect ? 700 : 400 }}>
                    Cholera Suspect (Rice-water stools)
                  </span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={typhoidFever}
                    onChange={(e) => setTyphoidFever(e.target.checked)}
                  />
                  <span>Prolonged High Fever (Typhoid Suspect)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={jaundice}
                    onChange={(e) => setJaundice(e.target.checked)}
                  />
                  <span>Jaundice / Dark Urine (Hepatitis A/E)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={dysentery}
                    onChange={(e) => setDysentery(e.target.checked)}
                  />
                  <span>Dysentery (Mucus/blood in stool)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    checked={severeVomiting}
                    onChange={(e) => setSevereVomiting(e.target.checked)}
                  />
                  <span>Severe Persistent Vomiting</span>
                </label>
              </div>
            </div>

            {/* Severity, Dehydration & Suspected Water Source */}
            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-dehydration">Dehydration Level *</label>
                <select
                  id="asha-case-dehydration"
                  className="form-select"
                  value={dehydration}
                  onChange={(e) => setDehydration(e.target.value as DehydrationLevel)}
                  required
                >
                  <option value="NONE">None / Normal Hydration</option>
                  <option value="MILD">Mild (Thirsty, slightly dry mouth)</option>
                  <option value="MODERATE">Moderate (Sunken eyes, poor skin turgor)</option>
                  <option value="SEVERE">Severe (Lethargic, rapid weak pulse — Urgent Referral)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-severity">Case Severity *</label>
                <select
                  id="asha-case-severity"
                  className="form-select"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as CaseSeverity)}
                  required
                >
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                  <option value="CRITICAL">Critical / Emergency</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-case-water-source">
                  Suspected Drinking Water Source
                </label>
                {isWaterLoading ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '6px' }}>Loading water sources...</div>
                ) : waterSources.length > 0 ? (
                  <select
                    id="asha-case-water-source"
                    className="form-select"
                    value={suspectedWaterSource}
                    onChange={(e) => setSuspectedWaterSource(e.target.value)}
                  >
                    <option value="">-- None / Unspecified --</option>
                    {waterSources.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name} ({ws.source_type_display})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--status-warning)', background: 'rgba(245, 158, 11, 0.08)', padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                    No registered water sources available for this village.
                  </div>
                )}
              </div>
            </div>

            {/* Field Notes & GPS */}
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label className="form-label" htmlFor="asha-case-notes" style={{ marginBottom: 0 }}>
                  Field Treatment Action & Clinical Notes
                </label>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCaptureGps}
                  style={{ fontSize: '0.75rem', padding: '3px 8px' }}
                >
                  <Navigation size={12} />
                  <span>{gpsCoords.lat ? `Tagged: ${gpsCoords.lat}, ${gpsCoords.lng}` : 'Tag Device GPS'}</span>
                </button>
              </div>
              <textarea
                id="asha-case-notes"
                className="form-control"
                rows={2}
                value={treatmentNotes}
                onChange={(e) => setTreatmentNotes(e.target.value)}
                placeholder="e.g., ORS packet and Zinc administered. Follow-up visit scheduled in 24 hours."
              />
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || !selectedVillage}
                style={{ minWidth: '180px' }}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Syndromic Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Field Water Testing */}
      {activeTab === 'water_test' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Droplet size={20} color="var(--accent-blue)" />
              Field Drinking Water Quality Test Log
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Field Test Kit (FTK) • Bacteriological & Physico-Chemical Parameters
            </span>
          </div>

          <form onSubmit={handleSubmitWaterTest}>
            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="asha-water-source">Tested Water Asset *</label>
                {isWaterLoading ? (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '6px' }}>Loading water assets...</div>
                ) : waterSources.length > 0 ? (
                  <select
                    id="asha-water-source"
                    className="form-select"
                    value={testWaterSource}
                    onChange={(e) => setTestWaterSource(e.target.value)}
                    required
                  >
                    <option value="">-- Select Water Source --</option>
                    {waterSources.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name} ({ws.source_type_display})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ fontSize: '0.85rem', color: 'var(--status-critical)', background: 'rgba(239, 68, 68, 0.08)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                    No registered water sources available for this village.
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-water-ph">Field pH (6.5 – 8.5 Safe) *</label>
                <input
                  id="asha-water-ph"
                  type="number"
                  step="0.1"
                  min="0"
                  max="14"
                  className="form-control"
                  value={testPh}
                  onChange={(e) => setTestPh(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asha-water-turbidity">Turbidity (NTU, &lt;5 Safe) *</label>
                <input
                  id="asha-water-turbidity"
                  type="number"
                  step="0.1"
                  min="0"
                  className="form-control"
                  value={testTurbidity}
                  onChange={(e) => setTestTurbidity(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.25rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: h2sVialPositive ? '1px solid var(--status-critical)' : '1px solid var(--border-color)' }}>
                <input
                  type="checkbox"
                  checked={h2sVialPositive}
                  onChange={(e) => setH2sVialPositive(e.target.checked)}
                />
                <div>
                  <div style={{ fontWeight: 600, color: h2sVialPositive ? 'var(--status-critical)' : 'inherit' }}>
                    H2S Strip / Vial Positive (Black discoloration)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Indicates bacteriological / sewage contamination in drinking water
                  </div>
                </div>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: coliformPositive ? '1px solid var(--status-critical)' : '1px solid var(--border-color)' }}>
                <input
                  type="checkbox"
                  checked={coliformPositive}
                  onChange={(e) => setColiformPositive(e.target.checked)}
                />
                <div>
                  <div style={{ fontWeight: 600, color: coliformPositive ? 'var(--status-critical)' : 'inherit' }}>
                    Coliform Presence Test Positive
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Positive indicators for fecal coliform organisms
                  </div>
                </div>
              </label>
            </div>

            <div className="form-group" style={{ marginTop: '1.25rem' }}>
              <label className="form-label" htmlFor="asha-water-notes">Inspection Observations</label>
              <textarea
                id="asha-water-notes"
                className="form-control"
                rows={2}
                value={waterNotes}
                onChange={(e) => setWaterNotes(e.target.value)}
              />
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || !testWaterSource || waterSources.length === 0}
                style={{ minWidth: '180px' }}
              >
                {isSubmitting ? 'Logging...' : 'Submit Water Test'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: My Submitted Reports Feed */}
      {activeTab === 'my_reports' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ClipboardList size={20} color="var(--accent-teal)" />
              My Submitted Syndromic Reports ({myCases.length})
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Live Record of Field Surveillance Cases
            </span>
          </div>

          {myCases.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              No syndromic reports submitted yet. Use the "Report Patient Case" tab above.
            </p>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Case ID</th>
                    <th>Demographics</th>
                    <th>Symptoms Presented</th>
                    <th>Location</th>
                    <th>Water Source</th>
                    <th>Dehydration & Severity</th>
                    <th>Onset Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myCases.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.8rem' }}>
                        #{c.id.slice(0, 8)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.age_group_display}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.gender_display}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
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
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.block_name || ''} ({c.district_name || ''})</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>
                          {c.suspected_water_source_name || <span style={{ color: 'var(--text-muted)' }}>None / Unspecified</span>}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>{c.dehydration_level_display}</div>
                        <span className={`badge ${c.severity === 'CRITICAL' ? 'badge-critical' : c.severity === 'SEVERE' ? 'badge-high' : 'badge-info'}`} style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                          {c.severity_display}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {c.onset_date}
                      </td>
                      <td>
                        <span className={`badge ${c.case_status === 'CONFIRMED' ? 'badge-critical' : c.case_status === 'HOSPITALIZED' ? 'badge-high' : 'badge-info'}`}>
                          {c.case_status_display}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
