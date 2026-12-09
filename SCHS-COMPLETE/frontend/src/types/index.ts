export type UserRole = 'ADMIN' | 'ASHA_WORKER' | 'HEALTH_OFFICER';

export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  role_display: string;
  phone_number?: string;
  employee_id?: string;
  assigned_village?: string;
  assigned_village_name?: string;
  assigned_phc?: string;
  assigned_phc_name?: string;
  is_admin_role: boolean;
  is_asha_worker: boolean;
  is_health_officer: boolean;
  created_at: string;
}

export interface State {
  id: string;
  name: string;
  code: string;
  districts_count: number;
  data_source?: string;
  source_reference?: string;
  provenance_metadata?: any;
  is_demo_data?: boolean;
}

export interface District {
  id: string;
  name: string;
  code: string;
  state: string;
  state_name: string;
  blocks_count: number;
  latitude?: number;
  longitude?: number;
  data_source?: string;
  source_reference?: string;
  provenance_metadata?: any;
  is_demo_data?: boolean;
}

export interface Block {
  id: string;
  name: string;
  code: string;
  district: string;
  district_name: string;
  state_id?: string;
  state_name?: string;
  villages_count: number;
  data_source?: string;
  source_reference?: string;
  provenance_metadata?: any;
  is_demo_data?: boolean;
}

export interface PrimaryHealthCenter {
  id: string;
  name: string;
  facility_type: 'PHC' | 'CHC' | 'SUB_CENTER' | 'TALUK_HOSPITAL' | 'DISTRICT_HOSPITAL';
  facility_type_display: string;
  block: string;
  block_name: string;
  district_id?: string;
  district_name: string;
  latitude?: number;
  longitude?: number;
  contact_number?: string;
  in_charge_name?: string;
  data_source?: string;
  source_reference?: string;
  provenance_metadata?: any;
  is_demo_data?: boolean;
}

export interface Village {
  id: string;
  name: string;
  census_village_code?: string;
  block: string;
  block_name: string;
  district_id: string;
  district_name: string;
  state_id?: string;
  state_name: string;
  primary_health_center?: string;
  phc_name?: string;
  latitude: number;
  longitude: number;
  population: number;
  is_high_risk: boolean;
  boundary_geojson?: any;
  data_source?: string;
  source_reference?: string;
  provenance_metadata?: any;
  is_demo_data?: boolean;
}

export interface WaterSource {
  id: string;
  name: string;
  source_code?: string;
  source_type: string;
  source_type_display: string;
  village: string;
  village_name: string;
  district_name: string;
  latitude: number;
  longitude: number;
  operational_status: 'FUNCTIONAL' | 'NON_FUNCTIONAL' | 'MAINTENANCE_REQUIRED' | 'CONTAMINATED';
  operational_status_display: string;
  data_source: string;
  is_public_source: boolean;
  depth_feet?: number;
  installation_year?: number;
}

export interface WaterQualityMeasurement {
  id: string;
  water_source: string;
  water_source_name: string;
  village_name: string;
  village_id: string;
  sample_timestamp: string;
  data_source: string;
  data_source_display: string;
  tested_by?: string;
  tested_by_name?: string;
  test_method: string;
  test_method_display: string;
  ph?: number;
  turbidity_ntu?: number;
  tds_mg_l?: number;
  temperature_c?: number;
  residual_chlorine_mg_l?: number;
  dissolved_oxygen_mg_l?: number;
  conductivity_us_cm?: number;
  coliform_present?: boolean;
  e_coli_cfu_100ml?: number;
  h2s_vial_positive?: boolean;
  notes?: string;
  created_at: string;
}

export type AgeGroup = '0_4' | '5_14' | '15_49' | '50_PLUS';
export type DehydrationLevel = 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE';
export type CaseSeverity = 'MILD' | 'MODERATE' | 'SEVERE' | 'CRITICAL';
export type CaseStatus = 'SUSPECTED' | 'CONFIRMED' | 'RECOVERED' | 'HOSPITALIZED' | 'DECEASED';

export interface HealthCaseReport {
  id: string;
  age_group: AgeGroup;
  age_group_display: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  gender_display: string;
  village: string;
  village_name: string;
  block_id?: string;
  block_name?: string;
  district_id?: string;
  district_name?: string;
  state_id?: string;
  state_name?: string;
  state_code?: string;
  acute_diarrhea: boolean;
  watery_diarrhea_cholera_suspect: boolean;
  typhoid_fever: boolean;
  jaundice_hepatitis: boolean;
  dysentery: boolean;
  severe_vomiting: boolean;
  dehydration_level: DehydrationLevel;
  dehydration_level_display: string;
  suspected_water_source?: string;
  suspected_water_source_name?: string;
  onset_date: string;
  severity: CaseSeverity;
  severity_display: string;
  case_status: CaseStatus;
  case_status_display: string;
  reported_by?: string;
  reported_by_name?: string;
  reported_by_role?: string;
  data_source: string;
  latitude?: number;
  longitude?: number;
  treatment_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface SensorNode {
  id: string;
  device_id: string;
  name: string;
  water_source: string;
  water_source_name: string;
  village_name: string;
  hardware_model: string;
  firmware_version: string;
  status: 'ONLINE' | 'OFFLINE' | 'FAULTY' | 'LOW_BATTERY' | 'MAINTENANCE';
  status_display: string;
  battery_percentage?: number;
  signal_rssi_dbm?: number;
  last_telemetry_at?: string;
}

export interface SensorTelemetry {
  id: string;
  sensor_node: string;
  device_id: string;
  timestamp: string;
  ph?: number;
  turbidity_ntu?: number;
  temperature_c?: number;
  battery_voltage?: number;
  signal_rssi?: number;
  raw_payload?: any;
}

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'UNDER_INVESTIGATION' | 'RESOLVED';
export type AlertType = 'WATER_CONTAMINATION_EXCEEDANCE' | 'DISEASE_OUTBREAK_CLUSTER' | 'EXTREME_WEATHER_FLOOD_RISK' | 'SENSOR_OFFLINE_ANOMALY';

export interface EarlyWarningAlert {
  id: string;
  alert_type: AlertType;
  alert_type_display: string;
  severity: AlertSeverity;
  severity_display: string;
  title: string;
  description: string;
  village: string;
  village_name: string;
  district_name: string;
  water_source?: string;
  water_source_name?: string;
  trigger_data?: any;
  status: AlertStatus;
  status_display: string;
  acknowledged_by?: string;
  acknowledged_by_name?: string;
  acknowledged_at?: string;
  resolution_notes?: string;
  resolved_by?: string;
  resolved_by_name?: string;
  resolved_at?: string;
  created_at: string;
}

export interface WeatherData {
  success: boolean;
  village_id: string;
  village_name: string;
  coordinates: { latitude: number; longitude: number };
  elevation_m?: number;
  current: {
    recorded_at: string;
    temperature_c: number;
    relative_humidity_percent: number;
    precipitation_mm: number;
    rain_mm: number;
    surface_pressure_hpa: number;
    wind_speed_kmh?: number;
    soil_temperature_c?: number;
    soil_moisture_m3_m3?: number;
  };
  daily_forecast?: any;
}

export interface DataQualitySummary {
  total_records_ingested: number;
  dataset_counts: {
    water_quality_measurements: number;
    health_case_reports: number;
    iot_sensor_telemetry: number;
    weather_records: number;
  };
  data_completeness_percentage: number;
  sensor_fleet_health: {
    total_sensor_nodes: number;
    online_sensor_nodes: number;
    offline_or_stale_nodes: number;
    fleet_uptime_percentage: number;
  };
  active_quality_issues_count: number;
  recent_audit_issues: Array<{
    id: string;
    entity_type: string;
    entity_id: string;
    issue_type: string;
    severity: string;
    description: string;
    created_at: string;
  }>;
}
