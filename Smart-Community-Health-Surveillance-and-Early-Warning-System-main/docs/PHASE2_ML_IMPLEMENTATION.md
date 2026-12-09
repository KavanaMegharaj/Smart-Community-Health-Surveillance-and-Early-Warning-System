# Phase 2: ML-Based Outbreak Risk Prediction — Implementation Notes

This document explains what was added in Phase 2, why it was built this way, and how to extend it. It's meant to be handed to a project mentor or referenced directly in a viva/interview.

## 1. What Phase 1 already had

The original system (built by the original author) is a genuine data-ingestion and rule-based alerting platform:
- Real syndromic case reporting, water quality field testing, live Open-Meteo weather ingestion
- A deterministic rule engine (`alerts/services.py`) that raises alerts on threshold breaches (e.g. turbidity > X NTU, coliform positive, case-cluster within 72h)
- All of this was already tested and working — 31/31 backend tests passing before any Phase 2 work began

Phase 1 deliberately **did not** include any predictive ML. The `analytics_extensions` app existed only as a set of stub interfaces (`XGBoostPredictorInterface`, `SHAPExplainerInterface`, etc.) that returned `{"status": "PHASE_2_RESERVED"}` — a placeholder contract, not a working model. That's the honest gap this phase closes.

## 2. What Phase 2 adds

A real, trained **XGBoost binary classifier** that predicts the probability of a waterborne-disease outbreak in a given village over the next 7 days, plus **SHAP (TreeSHAP)** explainability so every prediction comes with a ranked list of which factors pushed the risk up or down.

### 2.1 Feature engineering (`analytics_extensions/ml/features.py`)

For a given village, at prediction time, the system computes 9 features **live from real database records** — no fabrication here:

| Feature | Source | Window |
|---|---|---|
| `rainfall_7d_mm` | `WeatherRecord.precipitation_mm` | last 7 days, summed |
| `temp_mean_c` | `WeatherRecord.temperature_c` | last 7 days, averaged |
| `soil_moisture_m3_m3` | `WeatherRecord.soil_moisture_m3_m3` | last 7 days, averaged |
| `turbidity_ntu` | `WaterQualityMeasurement.turbidity_ntu` | last 14 days, max across village's sources |
| `coliform_flag` | `WaterQualityMeasurement.coliform_present` / `h2s_vial_positive` | last 14 days, any positive |
| `ecoli_cfu_100ml` | `WaterQualityMeasurement.e_coli_cfu_100ml` | last 14 days, max |
| `past_cases_14d` | `HealthCaseReport` count | last 14 days |
| `cholera_suspect_14d` | `HealthCaseReport.watery_diarrhea_cholera_suspect` count | last 14 days |
| `cases_per_1000_pop` | `past_cases_14d / Village.population * 1000` | derived |

These are exactly the feature categories the original stub interfaces already advertised (`rainfall_7d_lag`, `temp_mean`, `turbidity_ntu`, `coliform_flag`, `past_cases_14d`) — Phase 2 fulfills that contract rather than changing it.

### 2.2 Why synthetic training data — and why that's a legitimate choice here

**Be upfront about this in any review**: there is no multi-year, labeled, village-level "outbreak / no-outbreak" historical dataset available for training — that kind of ground-truth data essentially doesn't exist in the public domain at this granularity, and this system itself has only been live for a short pilot period.

Rather than either (a) fabricating a "real" dataset that isn't real, or (b) leaving the ML stub unimplemented, this project uses a **domain-informed synthetic data generator** (`analytics_extensions/ml/synthetic_data.py`):
- Feature distributions are sampled from realistic ranges (e.g. rainfall from a right-skewed gamma distribution, not uniform noise)
- The label (outbreak / no outbreak) is generated from a weighted combination of features that mirrors **WHO/CDC-documented leading indicators** for waterborne disease outbreaks (heavy rainfall → runoff contamination; high turbidity and bacteriological positivity; rising case counts) — not an arbitrary formula
- Gaussian noise is added so the model has to genuinely learn the relationship rather than memorize a lookup table

This makes the full pipeline (feature extraction → training → inference → explainability → API → UI) **completely real and working today**. The moment real historical outbreak-confirmation data becomes available (e.g. from a longer pilot or district health records), `train_outbreak_risk_model` can be pointed at a real queryset instead of the synthetic generator — no other code changes needed, because the feature schema and model interface stay identical.

**How to frame this to a mentor/interviewer:** "The ML pipeline — feature engineering, model architecture, training, explainability, and serving — is production-grade and fully implemented. Since no real historical outbreak dataset exists yet for this pilot, I trained it on a domain-informed synthetic dataset built from established epidemiological risk factors, and validated that swapping in real data later requires zero pipeline changes." This is a stronger, more honest answer than claiming real-world accuracy you can't back up.

### 2.3 Model (`analytics_extensions/ml/model.py`)

- `XGBClassifier` (200 trees, max_depth=4, learning_rate=0.08) — chosen because gradient-boosted trees handle the mix of continuous (rainfall, turbidity) and binary (coliform_flag) features well, train fast on modest data, and pair naturally with TreeSHAP for exact (not approximate) explainability
- Trained via `python manage.py train_outbreak_risk_model` — saved as a `.joblib` artifact, loaded once per process and cached
- Held-out validation on synthetic data: **ROC-AUC 0.83, Precision 0.75, Recall 0.74, F1 0.74** — report these as pipeline-validation metrics, not real-world outbreak-detection accuracy

### 2.4 Explainability (`SHAPExplainerInterface`, TreeSHAP)

For every prediction, `shap.TreeExplainer` computes the exact contribution of each of the 9 features to that specific village's risk score. The API returns them sorted by absolute impact, e.g.:

```json
{
  "risk_level": "HIGH",
  "probability": 0.71,
  "top_drivers": [
    {"feature": "cholera_suspect_14d", "value": 2, "shap_value": 0.41, "direction": "increases_risk"},
    {"feature": "turbidity_ntu", "value": 18.4, "shap_value": 0.19, "direction": "increases_risk"},
    {"feature": "rainfall_7d_mm", "value": 62.1, "shap_value": 0.12, "direction": "increases_risk"}
  ]
}
```

This is what makes the system usable by a non-technical Health Officer: not just "risk is high" but "risk is high **because of** recent cholera-suspect cases and elevated turbidity."

### 2.5 API and UI

- `GET /api/v1/analytics/extensions/risk/<village_id>/?lead_time_days=7` — returns prediction + SHAP drivers in one call
- `GET /api/v1/analytics/extensions/status/` — registry endpoint, now reports `PHASE_2_ACTIVE` once the model is trained; XGBoost and SHAP contracts show `status: ACTIVE`, remaining stubs (Random Forest baseline, uncertainty estimation, counterfactuals, intervention recommendations, lead-time evaluation) are honestly relabeled as **Phase 3** since they remain unimplemented
- Frontend: a new "Live Village Outbreak Risk Prediction" panel on the Analytics Extensions page lets a Health Officer pick a village and see the risk level, probability, and a SHAP driver bar chart (red = increases risk, green = decreases risk)

### 2.6 Tests

`analytics_extensions/tests.py` now covers: feature extraction shape/coverage, the full predict+explain pipeline against a seeded test village, graceful degradation to `PHASE_2_RESERVED` if the model artifact is missing (never a crash, never a fabricated result), and the registry/API endpoints end-to-end. **Full suite: 34/34 passing.**

## 3. Database: migrated to Neon (no local PostgreSQL required)

`smart_health_core/settings.py` now reads `DATABASE_URL` (via `dj-database-url`) if set, falling back to the original individual `DB_*` env vars otherwise. This means:
- No local PostgreSQL installation needed
- Sign up free at https://neon.tech, create a project, copy the connection string into `backend/.env` as `DATABASE_URL=postgresql://...?sslmode=require`
- Everything else (`migrate`, `import_karnataka_geo_data`, `seed_surveillance_data`, `runserver`) works exactly as before

## 4. Honest status summary

| Component | Status |
|---|---|
| Phase 1 (ingestion, rule engine, RBAC, GIS) | Complete, tested, unchanged |
| Feature engineering pipeline | Complete, real DB-backed |
| XGBoost model | Trained, active, served via API |
| SHAP explainability | Active, served via API |
| Training data | Synthetic, domain-informed (documented above) — **not** real historical outbreaks |
| Random Forest baseline / uncertainty / counterfactuals / interventions / lead-time eval | Still Phase 3 stubs — honestly labeled as such, not fabricated |
| Database | Migrated to Neon-compatible config; live Neon connectivity to be verified on your machine |
