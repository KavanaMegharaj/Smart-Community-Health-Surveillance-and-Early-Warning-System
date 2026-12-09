"""
Feature schema for the Phase 2 outbreak-risk model.

This is the single source of truth for feature names/order used by both
training (synthetic_data.py) and live inference (features.py). Keeping this
in one place means the model, the SHAP explainer, and the DB feature
extractor can never silently drift out of sync with each other.
"""

# Order matters: this exact order is what the model is trained on and what
# SHAP values are indexed against.
FEATURE_NAMES = [
    "rainfall_7d_mm",       # Total precipitation over the last 7 days (mm)
    "temp_mean_c",          # Mean air temperature over the last 7 days (°C)
    "soil_moisture_m3_m3",  # Mean soil moisture over the last 7 days (m3/m3)
    "turbidity_ntu",        # Latest water turbidity reading across village sources (NTU)
    "coliform_flag",        # 1 if any source tested coliform/H2S positive in last 14 days, else 0
    "ecoli_cfu_100ml",      # Max E. coli CFU/100mL across sources in last 14 days
    "past_cases_14d",       # Count of syndromic case reports in the village, last 14 days
    "cholera_suspect_14d",  # Count of cholera-suspect (rice-water diarrhea) cases, last 14 days
    "cases_per_1000_pop",   # past_cases_14d normalized by village population (per 1000)
]

FEATURE_DESCRIPTIONS = {
    "rainfall_7d_mm": "7-day cumulative rainfall (mm) — heavy rain drives runoff contamination of shallow water sources.",
    "temp_mean_c": "7-day mean air temperature (°C) — warmer temperatures favor bacterial growth in water.",
    "soil_moisture_m3_m3": "7-day mean soil moisture — saturated soil increases groundwater contamination risk.",
    "turbidity_ntu": "Latest turbidity reading (NTU) — cloudy water often indicates fecal/sediment contamination.",
    "coliform_flag": "Whether any recent water test was bacteriologically positive (coliform/H2S).",
    "ecoli_cfu_100ml": "Peak E. coli concentration recently measured — direct fecal contamination indicator.",
    "past_cases_14d": "Recent syndromic case volume — existing transmission momentum in the village.",
    "cholera_suspect_14d": "Recent cholera-suspect case count — strongest single predictor of an active outbreak.",
    "cases_per_1000_pop": "Case load normalized by population, so small and large villages are compared fairly.",
}

RISK_THRESHOLDS = {
    "LOW": 0.25,
    "MEDIUM": 0.50,
    "HIGH": 0.75,
    # >= 0.75 -> CRITICAL
}


def risk_level_from_probability(p: float) -> str:
    if p < RISK_THRESHOLDS["LOW"]:
        return "LOW"
    if p < RISK_THRESHOLDS["MEDIUM"]:
        return "MEDIUM"
    if p < RISK_THRESHOLDS["HIGH"]:
        return "HIGH"
    return "CRITICAL"
