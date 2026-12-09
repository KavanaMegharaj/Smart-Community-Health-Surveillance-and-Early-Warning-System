import React, { useEffect, useState } from 'react';
import { extensionsApi, locationsApi } from '../../services/api';
import type { Village } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Cpu,
  Shield,
  Layers,
  Sparkles,
  GitBranch,
  TrendingUp,
  Sliders,
  Award,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

const RISK_COLORS: Record<string, string> = {
  LOW: '#22c55e',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

const VillageRiskPredictor: React.FC = () => {
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedVillageId, setSelectedVillageId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    locationsApi.getVillages().then(setVillages).catch(() => setVillages([]));
  }, []);

  const runPrediction = async () => {
    if (!selectedVillageId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await extensionsApi.getVillageRisk(selectedVillageId, 7);
      if (data.status === 'PHASE_2_RESERVED') {
        setError(data.message || 'Model not trained yet.');
      } else {
        setResult(data);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Prediction failed. Is the backend running and the model trained?'
      );
    } finally {
      setLoading(false);
    }
  };

  const chartData = (result?.top_drivers ?? [])
    .slice(0, 6)
    .map((d: any) => ({ name: d.feature, impact: d.shap_value }));

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title" style={{ fontSize: '1rem' }}>
          <TrendingUp size={18} color="var(--accent-teal)" />
          Live Village Outbreak Risk Prediction (XGBoost + SHAP)
        </h3>
        <span className="badge badge-info">Phase 2 — Active</span>
      </div>

      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
        Select a village to run the trained XGBoost model against its live weather, water-quality,
        and surveillance data, and see exactly which factors are driving the prediction via SHAP.
      </p>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <select
          value={selectedVillageId}
          onChange={(e) => setSelectedVillageId(e.target.value)}
          style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', minWidth: '220px' }}
        >
          <option value="">Select a village…</option>
          {villages.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.block_name})
            </option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={runPrediction} disabled={!selectedVillageId || loading}>
          {loading ? <Loader2 size={16} className="spin" /> : 'Predict Risk'}
        </button>
      </div>

      {error && (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '0.75rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
          <AlertTriangle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Risk Level (next 7 days)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: RISK_COLORS[result.risk_level] }}>
                {result.risk_level}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Predicted Probability</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{(result.probability * 100).toFixed(1)}%</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Model Base Rate</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{(result.base_rate * 100).toFixed(1)}%</div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              What's driving this prediction (SHAP feature attribution)
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 30 }}>
                <XAxis type="number" />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="impact">
                  {chartData.map((entry: any, i: number) => (
                    <Cell key={i} fill={entry.impact > 0 ? '#ef4444' : '#22c55e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Red bars push risk up, green bars push risk down. Bar length = strength of that feature's
              contribution to this specific village's prediction (TreeSHAP local attribution).
            </p>
          </div>
        </div>
      )}
    </div>
  );
};


export const AnalyticsExtensionsPage: React.FC = () => {
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        await extensionsApi.getStatus();
      } catch (err) {
        console.error('Failed to fetch ML extensions status:', err);
      }
    };
    fetchStatus();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header Bar */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={24} color="var(--accent-teal)" />
            Phase 2 Machine Learning & Explainable AI Extension Architecture
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Architectural interfaces, feature schemas, and execution boundaries prepared for Phase 2 data fusion
          </p>
        </div>

        <span className="badge badge-info" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
          Phase 1: Real Ingestion Foundation
        </span>
      </div>

      {/* Phase 1 Boundary Enforcement Banner */}
      <div style={{ padding: '1.25rem', background: 'rgba(13, 148, 136, 0.1)', border: '1px solid rgba(13, 148, 136, 0.3)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
        <Shield size={24} color="var(--accent-teal)" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-teal-light)' }}>
            Strict Phase 1 Architectural Integrity
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.6 }}>
            In accordance with core engineering principles, Phase 1 focuses exclusively on genuine real-time data ingestion (Live Open-Meteo meteorological API, syndromic surveillance reporting, raw water testing parameters, and ESP32 IoT telemetry). <strong>No machine learning predictions, artificial WQI scores, or simulated predictions are fabricated in Phase 1.</strong> Below are the established architectural contracts and extension points for Phase 2 ML integration.
          </p>
        </div>
      </div>

      {/* Live Phase 2 Prediction Panel */}
      <VillageRiskPredictor />

      {/* 7 Core Phase 2 Extension Point Modules Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        {/* 1. XGBoost */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <TrendingUp size={18} color="var(--accent-teal)" />
              1. XGBoost Early Warning Predictor
            </h3>
            <span className="badge badge-safe">Phase 2 — Active</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Gradient boosted tree model trained on aggregated rainfall lags, soil moisture, temperature anomalies, and historical syndromic case spikes.
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: XGBoostPredictorInterface.predict_risk(village_id, lead_time_days)
          </div>
        </div>

        {/* 2. Random Forest */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <GitBranch size={18} color="var(--accent-blue)" />
              2. Random Forest Baseline Model
            </h3>
            <span className="badge badge-medium">Phase 3</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Ensemble decision trees serving as a robust benchmark classifier across environmental features and water quality indicators.
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: RandomForestPredictorInterface.predict_risk(village_id)
          </div>
        </div>

        {/* 3. SHAP */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <Sparkles size={18} color="#c084fc" />
              3. Explainable AI (TreeSHAP)
            </h3>
            <span className="badge badge-safe">Phase 2 — Active</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Local and global feature attribution via Shapley values, highlighting why a specific village was flagged as high risk (e.g. 7-day rainfall runoff contribution).
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: SHAPExplainerInterface.explain_prediction(model_name, instance)
          </div>
        </div>

        {/* 4. Uncertainty Estimation */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <Shield size={18} color="var(--accent-cyan)" />
              4. Uncertainty Estimation
            </h3>
            <span className="badge badge-medium">Phase 3</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Conformal prediction and probabilistic intervals providing epidemiological confidence bounds to prevent false alarms.
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: UncertaintyEstimatorInterface.estimate_confidence(pred_id)
          </div>
        </div>

        {/* 5. Counterfactual Explanations */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <Sliders size={18} color="var(--status-high)" />
              5. Counterfactual Explanations
            </h3>
            <span className="badge badge-medium">Phase 3</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            'What-if' actionable recourse generation (e.g., "If turbidity drops below 3.0 NTU and residual chlorine increases to 0.4 mg/L, risk score decreases by 65%").
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: CounterfactualExplainerInterface.generate_counterfactuals(...)
          </div>
        </div>

        {/* 6. Intervention Recommendations */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <Award size={18} color="var(--status-safe)" />
              6. Targeted Public Health Interventions
            </h3>
            <span className="badge badge-medium">Phase 3</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Prescriptive decision support engine recommending optimal mitigation protocols (Chlorine tablet distribution, tube well sanitization, medical camp dispatch).
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: InterventionRecommendationInterface.recommend_interventions(...)
          </div>
        </div>

        {/* 7. Lead-Time Evaluation */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <Layers size={18} color="var(--accent-purple)" />
              7. Lead-Time Evaluation Horizon
            </h3>
            <span className="badge badge-medium">Phase 3</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Rigorous evaluation benchmarks assessing model sensitivity, specificity, and outbreak lead-times (3-Day, 7-Day, and 14-Day early warning horizons).
          </p>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            Contract: LeadTimeEvaluatorInterface.evaluate_lead_time(window_days)
          </div>
        </div>
      </div>
    </div>
  );
};
