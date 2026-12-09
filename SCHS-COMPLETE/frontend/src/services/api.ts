import axios from 'axios';
import type {
  User,
  State,
  District,
  Block,
  PrimaryHealthCenter,
  Village,
  WaterSource,
  WaterQualityMeasurement,
  HealthCaseReport,
  SensorNode,
  SensorTelemetry,
  EarlyWarningAlert,
  WeatherData,
  DataQualitySummary,
} from '../types';

const API_BASE_URL = 'http://localhost:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT access token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatic token refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && localStorage.getItem('refresh_token')) {
      originalRequest._retry = true;
      try {
        const refresh = localStorage.getItem('refresh_token');
        const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh });
        if (res.data.access) {
          localStorage.setItem('access_token', res.data.access);
          originalRequest.headers.Authorization = `Bearer ${res.data.access}`;
          return apiClient(originalRequest);
        }
      } catch (refreshErr) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authApi = {
  login: async (credentials: { username: string; password: string }) => {
    const res = await apiClient.post('/auth/token/', credentials);
    return res.data;
  },
  getProfile: async (): Promise<User> => {
    const res = await apiClient.get('/auth/me/');
    return res.data;
  },
  getUsers: async (role?: string) => {
    const res = await apiClient.get('/auth/users/', { params: { role } });
    return res.data.results ?? res.data;
  },
  createUser: async (userData: any) => {
    const res = await apiClient.post('/auth/users/', userData);
    return res.data;
  },
};

// Locations Services (Parent-Child Hierarchy)
export const locationsApi = {
  getStates: async (params?: { is_demo_data?: boolean; code?: string }): Promise<State[]> => {
    const res = await apiClient.get('/locations/states/', { params });
    return res.data.results ?? res.data;
  },
  getDistricts: async (params?: { state_id?: string; state_code?: string; is_demo_data?: boolean }): Promise<District[]> => {
    const res = await apiClient.get('/locations/districts/', { params });
    return res.data.results ?? res.data;
  },
  getBlocks: async (params?: { district_id?: string; state_id?: string; state_code?: string; is_demo_data?: boolean }): Promise<Block[]> => {
    const res = await apiClient.get('/locations/blocks/', { params });
    return res.data.results ?? res.data;
  },
  getPHCs: async (params?: { block_id?: string; district_id?: string; state_code?: string; is_demo_data?: boolean }): Promise<PrimaryHealthCenter[]> => {
    const res = await apiClient.get('/locations/phcs/', { params });
    return res.data.results ?? res.data;
  },
  getVillages: async (params?: {
    block_id?: string;
    district_id?: string;
    state_id?: string;
    state_code?: string;
    phc_id?: string;
    high_risk?: boolean;
    is_demo_data?: boolean;
  }): Promise<Village[]> => {
    const res = await apiClient.get('/locations/villages/', { params });
    return res.data.results ?? res.data;
  },
};

// Surveillance Services
export const surveillanceApi = {
  getCases: async (params?: {
    village_id?: string;
    block_id?: string;
    district_id?: string;
    state_code?: string;
    mine?: boolean;
    severity?: string;
    case_status?: string;
  }): Promise<HealthCaseReport[]> => {
    const res = await apiClient.get('/surveillance/cases/', { params });
    return res.data.results ?? res.data;
  },
  createCase: async (caseData: Partial<HealthCaseReport>): Promise<HealthCaseReport> => {
    const res = await apiClient.post('/surveillance/cases/', caseData);
    return res.data;
  },
  updateCaseStatus: async (caseId: string, payload: { case_status: string; treatment_notes?: string }): Promise<HealthCaseReport> => {
    const res = await apiClient.post(`/surveillance/cases/${caseId}/update-status/`, payload);
    return res.data;
  },
  getAnalytics: async (days: number = 30, villageId?: string, districtId?: string, blockId?: string, stateCode?: string) => {
    const res = await apiClient.get('/surveillance/analytics/', {
      params: { days, village_id: villageId, district_id: districtId, block_id: blockId, state_code: stateCode },
    });
    return res.data;
  },
};

// Water Quality Services
export const waterApi = {
  getSources: async (params?: { village_id?: string; source_type?: string }): Promise<WaterSource[]> => {
    const res = await apiClient.get('/water/sources/', { params });
    return res.data.results ?? res.data;
  },
  createSource: async (sourceData: Partial<WaterSource>): Promise<WaterSource> => {
    const res = await apiClient.post('/water/sources/', sourceData);
    return res.data;
  },
  getMeasurements: async (params?: { water_source_id?: string; village_id?: string }): Promise<WaterQualityMeasurement[]> => {
    const res = await apiClient.get('/water/measurements/', { params });
    return res.data.results ?? res.data;
  },
  createMeasurement: async (measurementData: Partial<WaterQualityMeasurement>): Promise<WaterQualityMeasurement> => {
    const res = await apiClient.post('/water/measurements/', measurementData);
    return res.data;
  },
};

// IoT Sensors Services
export const sensorsApi = {
  getNodes: async (params?: { village_id?: string; status?: string }): Promise<SensorNode[]> => {
    const res = await apiClient.get('/sensors/nodes/', { params });
    return res.data.results ?? res.data;
  },
  getTelemetry: async (params?: { device_id?: string; sensor_node_id?: string }): Promise<SensorTelemetry[]> => {
    const res = await apiClient.get('/sensors/telemetry/', { params });
    return res.data.results ?? res.data;
  },
};

// Alerts Services
export const alertsApi = {
  getAlerts: async (params?: { village_id?: string; severity?: string; status?: string; active_only?: boolean }): Promise<EarlyWarningAlert[]> => {
    const res = await apiClient.get('/alerts/', { params });
    return res.data.results ?? res.data;
  },
  acknowledgeAlert: async (alertId: string): Promise<EarlyWarningAlert> => {
    const res = await apiClient.post(`/alerts/${alertId}/acknowledge/`);
    return res.data;
  },
  resolveAlert: async (alertId: string, resolution_notes: string): Promise<EarlyWarningAlert> => {
    const res = await apiClient.post(`/alerts/${alertId}/resolve/`, { resolution_notes });
    return res.data;
  },
};

// Weather Services (Open-Meteo Backend Integration)
export const weatherApi = {
  getLiveWeather: async (villageId: string): Promise<WeatherData> => {
    const res = await apiClient.get('/weather/live/', { params: { village_id: villageId } });
    return res.data;
  },
  getHistory: async (villageId: string, days: number = 7) => {
    const res = await apiClient.get('/weather/history/', { params: { village_id: villageId, days } });
    return res.data;
  },
};

// Data Quality Services
export const dataQualityApi = {
  getSummary: async (): Promise<DataQualitySummary> => {
    const res = await apiClient.get('/data-quality/summary/');
    return res.data;
  },
  getLogs: async (params?: { is_resolved?: boolean; severity?: string }) => {
    const res = await apiClient.get('/data-quality/logs/', { params });
    return res.data.results ?? res.data;
  },
  runAudit: async () => {
    const res = await apiClient.post('/data-quality/run-audit/');
    return res.data;
  },
};

// Phase 2 ML Extensions Registry
export const extensionsApi = {
  getStatus: async () => {
    const res = await apiClient.get('/analytics/extensions/status/');
    return res.data;
  },
  getVillageRisk: async (villageId: string, leadTimeDays: number = 7) => {
    const res = await apiClient.get(`/analytics/extensions/risk/${villageId}/`, {
      params: { lead_time_days: leadTimeDays },
    });
    return res.data;
  },
};
