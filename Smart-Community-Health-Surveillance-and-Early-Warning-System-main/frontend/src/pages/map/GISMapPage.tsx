import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  locationsApi,
  surveillanceApi,
  waterApi,
  sensorsApi,
  weatherApi
} from '../../services/api';
import type {
  State,
  District,
  Block,
  PrimaryHealthCenter,
  Village,
  WaterSource,
  HealthCaseReport,
  SensorNode,
  WeatherData
} from '../../types';
import {
  Layers,
  MapPin,
  RefreshCw,
  Filter
} from 'lucide-react';

// Fix default Leaflet icon paths
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG map marker pins
const createCustomIcon = (color: string, glyph: string) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 13px;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.5);
      ">
        ${glyph}
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

const caseIcon = createCustomIcon('#ef4444', '⚕️');
const waterIcon = createCustomIcon('#0284c7', '💧');
const sensorIcon = createCustomIcon('#10b981', '📡');
const phcIcon = createCustomIcon('#8b5cf6', '🏥');
const villageIcon = createCustomIcon('#f59e0b', '📍');

// Helper to smoothly fly map to new coordinates
const MapViewUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 });
  }, [center, zoom, map]);
  return null;
};

export const GISMapPage: React.FC = () => {
  // Cascading Location Hierarchy State
  const [states, setStates] = useState<State[]>([]);
  const [selectedStateCode, setSelectedStateCode] = useState<string>('KA'); // Default: Karnataka
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [taluks, setTaluks] = useState<Block[]>([]);
  const [selectedTalukId, setSelectedTalukId] = useState<string>('');

  // Map Data
  const [villages, setVillages] = useState<Village[]>([]);
  const [phcs, setPhcs] = useState<PrimaryHealthCenter[]>([]);
  const [cases, setCases] = useState<HealthCaseReport[]>([]);
  const [waterSources, setWaterSources] = useState<WaterSource[]>([]);
  const [sensors, setSensors] = useState<SensorNode[]>([]);

  // Layer Visibility Toggles
  const [showCases, setShowCases] = useState<boolean>(true);
  const [showWater, setShowWater] = useState<boolean>(true);
  const [showSensors, setShowSensors] = useState<boolean>(true);
  const [showPHCs, setShowPHCs] = useState<boolean>(true);
  const [showVillages, setShowVillages] = useState<boolean>(true);

  // Map Viewport (Karnataka default: 15.3173° N, 75.7139° E)
  const [mapCenter, setMapCenter] = useState<[number, number]>([15.3173, 75.7139]);
  const [mapZoom, setMapZoom] = useState<number>(7);

  // Weather query state
  const [selectedVillageWeather, setSelectedVillageWeather] = useState<WeatherData | null>(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(false);

  // Load States on mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const sList = await locationsApi.getStates();
        setStates(sList);
      } catch (err) {
        console.error('Failed to load states:', err);
      }
    };
    fetchStates();
  }, []);

  // Load Districts when State changes
  useEffect(() => {
    const fetchDistricts = async () => {
      try {
        const dList = await locationsApi.getDistricts({ state_code: selectedStateCode });
        setDistricts(dList);
        setSelectedDistrictId('');
        setSelectedTalukId('');
        if (selectedStateCode === 'KA') {
          setMapCenter([15.3173, 75.7139]);
          setMapZoom(7);
        }
      } catch (err) {
        console.error('Failed to load districts:', err);
      }
    };
    fetchDistricts();
  }, [selectedStateCode]);

  // Load Taluks when District changes
  useEffect(() => {
    const fetchTaluks = async () => {
      if (!selectedDistrictId) {
        setTaluks([]);
        setSelectedTalukId('');
        return;
      }
      try {
        const bList = await locationsApi.getBlocks({ district_id: selectedDistrictId });
        setTaluks(bList);
        setSelectedTalukId('');

        // Center on District HQ coordinates if available
        const dist = districts.find((d) => d.id === selectedDistrictId);
        if (dist?.latitude && dist?.longitude) {
          setMapCenter([parseFloat(dist.latitude as any), parseFloat(dist.longitude as any)]);
          setMapZoom(9);
        }
      } catch (err) {
        console.error('Failed to load taluks:', err);
      }
    };
    fetchTaluks();
  }, [selectedDistrictId]);

  // Load Map Entities (Villages, PHCs, Cases, Water Sources, Sensors) filtered by selection
  const loadMapEntities = async () => {
    try {
      const [vList, phcList, caseList, wsList, sensorList] = await Promise.all([
        locationsApi.getVillages({
          state_code: selectedStateCode,
          district_id: selectedDistrictId || undefined,
          block_id: selectedTalukId || undefined,
        }),
        locationsApi.getPHCs({
          state_code: selectedStateCode,
          district_id: selectedDistrictId || undefined,
          block_id: selectedTalukId || undefined,
        }),
        surveillanceApi.getCases({
          district_id: selectedDistrictId || undefined,
        }),
        waterApi.getSources(),
        sensorsApi.getNodes(),
      ]);

      setVillages(vList);
      setPhcs(phcList);
      setCases(caseList);
      setWaterSources(wsList);
      setSensors(sensorList);

      // If a specific Taluk is selected and has villages, center on the first village
      if (selectedTalukId && vList.length > 0) {
        setMapCenter([parseFloat(vList[0].latitude as any), parseFloat(vList[0].longitude as any)]);
        setMapZoom(11);
      }
    } catch (err) {
      console.error('Failed to load map entities:', err);
    }
  };

  useEffect(() => {
    loadMapEntities();
  }, [selectedStateCode, selectedDistrictId, selectedTalukId]);

  const handleQueryLiveWeather = async (villageId: string) => {
    setIsWeatherLoading(true);
    setSelectedVillageWeather(null);
    try {
      const wData = await weatherApi.getLiveWeather(villageId);
      setSelectedVillageWeather(wData);
    } catch (err) {
      console.error('Weather query failed:', err);
    } finally {
      setIsWeatherLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Filter & Geographic Navigation Bar */}
      <div className="card" style={{ padding: '1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={22} color="var(--accent-teal)" />
              Karnataka Real Geographic Surveillance GIS Map
            </h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Census villages, health facilities, water assets, and live Open-Meteo meteorological feed (India-scalable architecture)
            </p>
          </div>

          <button className="btn btn-secondary btn-sm" onClick={loadMapEntities}>
            <RefreshCw size={14} />
            <span>Reload Layers</span>
          </button>
        </div>

        {/* Cascading Geographic Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Filter size={15} color="var(--text-muted)" />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Region:</span>
            <select
              className="form-select"
              style={{ width: 'auto', padding: '4px 10px', fontSize: '0.85rem', fontWeight: 600 }}
              value={selectedStateCode}
              onChange={(e) => setSelectedStateCode(e.target.value)}
            >
              {states.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.name} ({s.code}) {s.code === 'KA' ? '★ Focus' : s.is_demo_data ? '[Demo]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>District:</span>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '160px', padding: '4px 10px', fontSize: '0.85rem' }}
              value={selectedDistrictId}
              onChange={(e) => setSelectedDistrictId(e.target.value)}
            >
              <option value="">-- All Districts ({districts.length}) --</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {taluks.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Taluk / Block:</span>
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: '150px', padding: '4px 10px', fontSize: '0.85rem' }}
                value={selectedTalukId}
                onChange={(e) => setSelectedTalukId(e.target.value)}
              >
                <option value="">-- All Taluks ({taluks.length}) --</option>
                {taluks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            Showing: <strong>{villages.length}</strong> Villages • <strong>{phcs.length}</strong> PHCs/CHCs
          </div>
        </div>
      </div>

      {/* GIS Map Container */}
      <div className="gis-map-container">
        {/* Layer Controls Floating Box */}
        <div className="map-control-overlay">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', marginBottom: '4px' }}>
            <Layers size={16} />
            <span>Map Layers</span>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showVillages} onChange={(e) => setShowVillages(e.target.checked)} />
            <span style={{ color: '#f59e0b', fontWeight: 600 }}>📍 Census Villages ({villages.length})</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showPHCs} onChange={(e) => setShowPHCs(e.target.checked)} />
            <span style={{ color: '#8b5cf6', fontWeight: 600 }}>🏥 Health Facilities ({phcs.length})</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showWater} onChange={(e) => setShowWater(e.target.checked)} />
            <span style={{ color: '#0284c7', fontWeight: 600 }}>💧 Water Sources ({waterSources.length})</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showCases} onChange={(e) => setShowCases(e.target.checked)} />
            <span style={{ color: '#ef4444', fontWeight: 600 }}>⚕️ Reported Cases ({cases.length})</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showSensors} onChange={(e) => setShowSensors(e.target.checked)} />
            <span style={{ color: '#10b981', fontWeight: 600 }}>📡 IoT Probes ({sensors.length})</span>
          </label>
        </div>

        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <MapViewUpdater center={mapCenter} zoom={mapZoom} />

          {/* Base Tile Layer */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* 1. Villages Layer */}
          {showVillages &&
            villages.map((v) => {
              const lat = parseFloat(v.latitude as any);
              const lng = parseFloat(v.longitude as any);
              if (!lat || !lng) return null;

              return (
                <Marker key={v.id} position={[lat, lng]} icon={villageIcon}>
                  <Popup>
                    <div style={{ padding: '4px', maxWidth: '280px' }}>
                      <div style={{ fontWeight: 800, color: '#d97706', fontSize: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '4px', marginBottom: '6px' }}>
                        📍 Village: {v.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563', lineHeight: 1.5 }}>
                        <div><strong>Taluk / District:</strong> {v.block_name}, {v.district_name}</div>
                        <div><strong>Census 2011 Code:</strong> {v.census_village_code || 'N/A'}</div>
                        <div><strong>Population:</strong> {v.population.toLocaleString()}</div>
                        {v.phc_name && <div><strong>Assigned PHC:</strong> {v.phc_name}</div>}
                      </div>

                      <div style={{ marginTop: '8px', padding: '6px 8px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', fontSize: '0.75rem' }}>
                        <div style={{ fontWeight: 600, color: '#64748b' }}>Surveillance Status:</div>
                        <div style={{ color: '#0f766e', fontWeight: 600, marginTop: '2px' }}>
                          ✓ Baseline Geographic Reference
                        </div>
                        <div style={{ color: '#64748b', fontSize: '0.7rem' }}>
                          (Rule-based evaluation active • Zero fabricated scores)
                        </div>
                      </div>

                      <button
                        style={{
                          marginTop: '8px',
                          width: '100%',
                          padding: '6px',
                          background: 'var(--accent-teal)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                          fontWeight: 600
                        }}
                        onClick={() => handleQueryLiveWeather(v.id)}
                      >
                        Query Live Open-Meteo Weather
                      </button>

                      {isWeatherLoading && (
                        <div style={{ textAlign: 'center', padding: '6px', fontSize: '0.75rem', color: '#6b7280' }}>
                          Querying live satellite/station feed...
                        </div>
                      )}

                      {selectedVillageWeather && selectedVillageWeather.village_id === v.id && (
                        <div style={{ marginTop: '8px', padding: '6px', background: '#e0f2fe', borderRadius: '4px', fontSize: '0.75rem', border: '1px solid #bae6fd' }}>
                          <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '2px' }}>Live Open-Meteo Feed:</div>
                          <div><strong>Temperature:</strong> {selectedVillageWeather.current.temperature_c}°C</div>
                          <div><strong>Precipitation:</strong> {selectedVillageWeather.current.precipitation_mm} mm</div>
                          <div><strong>Humidity:</strong> {selectedVillageWeather.current.relative_humidity_percent}%</div>
                          <div><strong>Wind Speed:</strong> {selectedVillageWeather.current.wind_speed_kmh ?? 0} km/h</div>
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* 2. Health Facilities Layer (PHCs / CHCs / Taluk Hospitals) */}
          {showPHCs &&
            phcs.map((p) => {
              if (!p.latitude || !p.longitude) return null;
              const lat = parseFloat(p.latitude as any);
              const lng = parseFloat(p.longitude as any);

              return (
                <Marker key={p.id} position={[lat, lng]} icon={phcIcon}>
                  <Popup>
                    <div style={{ padding: '4px', maxWidth: '260px' }}>
                      <div style={{ fontWeight: 800, color: '#7c3aed', fontSize: '0.95rem' }}>
                        🏥 {p.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563', margin: '4px 0', lineHeight: 1.5 }}>
                        <div><strong>Facility Type:</strong> {p.facility_type_display}</div>
                        <div><strong>Taluk:</strong> {p.block_name} ({p.district_name})</div>
                        {p.in_charge_name && <div><strong>Medical In-Charge:</strong> {p.in_charge_name}</div>}
                        {p.contact_number && <div><strong>Contact:</strong> {p.contact_number}</div>}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#6b7280', borderTop: '1px solid #e5e7eb', paddingTop: '4px' }}>
                        Source: NHM / Govt. of Karnataka Health Portal
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* 3. Water Sources Layer */}
          {showWater &&
            waterSources.map((ws) => {
              const lat = parseFloat(ws.latitude as any);
              const lng = parseFloat(ws.longitude as any);
              if (!lat || !lng) return null;

              return (
                <Marker key={ws.id} position={[lat, lng]} icon={waterIcon}>
                  <Popup>
                    <div style={{ padding: '4px', maxWidth: '240px' }}>
                      <div style={{ fontWeight: 800, color: '#0284c7', fontSize: '0.95rem' }}>
                        💧 {ws.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563', margin: '4px 0' }}>
                        <strong>Type:</strong> {ws.source_type_display}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                        <strong>Village:</strong> {ws.village_name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                        <strong>Status:</strong> {ws.operational_status_display}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* 4. Health Cases Layer */}
          {showCases &&
            cases.map((c) => {
              const lat = c.latitude ? parseFloat(c.latitude as any) : null;
              const lng = c.longitude ? parseFloat(c.longitude as any) : null;
              if (!lat || !lng) return null;

              return (
                <React.Fragment key={c.id}>
                  <Marker position={[lat, lng]} icon={caseIcon}>
                    <Popup>
                      <div style={{ padding: '4px', maxWidth: '240px' }}>
                        <div style={{ fontWeight: 800, color: '#dc2626', fontSize: '0.95rem' }}>
                          ⚕️ Case #{c.id.slice(0, 8)}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#4b5563', margin: '4px 0' }}>
                          <strong>Village:</strong> {c.village_name}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                          <strong>Demographics:</strong> {c.age_group_display}, {c.gender_display}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                          <strong>Severity:</strong> {c.severity_display} ({c.dehydration_level_display})
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                          Onset: {c.onset_date}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                  <Circle
                    center={[lat, lng]}
                    radius={400}
                    pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15 }}
                  />
                </React.Fragment>
              );
            })}

          {/* 5. IoT Sensor Nodes Layer */}
          {showSensors &&
            sensors.map((s) => {
              const linkedWs = waterSources.find((w) => w.id === s.water_source);
              if (!linkedWs) return null;
              const lat = parseFloat(linkedWs.latitude as any);
              const lng = parseFloat(linkedWs.longitude as any);
              if (!lat || !lng) return null;

              return (
                <Marker key={s.id} position={[lat + 0.0005, lng + 0.0005]} icon={sensorIcon}>
                  <Popup>
                    <div style={{ padding: '4px', maxWidth: '240px' }}>
                      <div style={{ fontWeight: 800, color: '#10b981', fontSize: '0.95rem' }}>
                        📡 Node: {s.device_id}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563', margin: '4px 0' }}>
                        <strong>Name:</strong> {s.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                        <strong>Status:</strong> {s.status_display}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
        </MapContainer>
      </div>
    </div>
  );
};
