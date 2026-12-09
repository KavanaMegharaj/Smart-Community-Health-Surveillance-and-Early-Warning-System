import React, { useEffect } from 'react';
import { extensionsApi } from '../../services/api';
import {
  Cpu,
  Shield,
  Layers,
  Sparkles,
  GitBranch,
  TrendingUp,
  Sliders,
  Award
} from 'lucide-react';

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

      {/* 7 Core Phase 2 Extension Point Modules Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        {/* 1. XGBoost */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem' }}>
              <TrendingUp size={18} color="var(--accent-teal)" />
              1. XGBoost Early Warning Predictor
            </h3>
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
            <span className="badge badge-medium">Phase 2</span>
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
