"""
Live feature extraction: turns real rows in weather / water_quality /
surveillance into the exact feature vector the model was trained on.

This is the boundary between "real ingested data" (Phase 1) and "model
inference" (Phase 2) — everything above this module is genuine database
state, nothing is invented here.
"""
from datetime import timedelta
from django.utils import timezone
from django.db.models import Avg, Sum, Max, Count, Q

from .feature_schema import FEATURE_NAMES


def extract_village_features(village) -> dict:
    """
    Builds the feature dict for a single Village instance using its most
    recent real records. Any missing signal defaults to a conservative
    (low-risk) value rather than raising, so a village with sparse data
    still gets a usable (if uncertain) prediction.
    """
    now = timezone.now()
    window_7d = now - timedelta(days=7)
    window_14d = now - timedelta(days=14)

    # --- Weather (last 7 days) ---
    weather_qs = village.weather_records.filter(recorded_at__gte=window_7d)
    weather_agg = weather_qs.aggregate(
        rainfall_7d_mm=Sum("precipitation_mm"),
        temp_mean_c=Avg("temperature_c"),
        soil_moisture_m3_m3=Avg("soil_moisture_m3_m3"),
    )

    # --- Water quality (last 14 days, across all sources in the village) ---
    measurements_qs = None
    try:
        from water_quality.models import WaterQualityMeasurement
        measurements_qs = WaterQualityMeasurement.objects.filter(
            water_source__village=village,
            sample_timestamp__gte=window_14d,
        )
    except Exception:
        pass

    turbidity_ntu = 0.0
    coliform_flag = 0
    ecoli_cfu_100ml = 0.0
    if measurements_qs is not None:
        wq_agg = measurements_qs.aggregate(
            turbidity_ntu=Max("turbidity_ntu"),
            ecoli_cfu_100ml=Max("e_coli_cfu_100ml"),
        )
        turbidity_ntu = float(wq_agg["turbidity_ntu"] or 0.0)
        ecoli_cfu_100ml = float(wq_agg["ecoli_cfu_100ml"] or 0.0)
        coliform_flag = 1 if measurements_qs.filter(
            coliform_present=True
        ).exists() or measurements_qs.filter(h2s_vial_positive=True).exists() else 0

    # --- Surveillance (last 14 days) ---
    from surveillance.models import HealthCaseReport
    cases_qs = HealthCaseReport.objects.filter(village=village, created_at__gte=window_14d)
    case_agg = cases_qs.aggregate(
        past_cases_14d=Count("id"),
        cholera_suspect_14d=Count("id", filter=Q(watery_diarrhea_cholera_suspect=True)),
    )
    past_cases_14d = case_agg["past_cases_14d"] or 0
    cholera_suspect_14d = case_agg["cholera_suspect_14d"] or 0
    population = village.population or 1
    cases_per_1000_pop = (past_cases_14d / population) * 1000.0

    features = {
        "rainfall_7d_mm": float(weather_agg["rainfall_7d_mm"] or 0.0),
        "temp_mean_c": float(weather_agg["temp_mean_c"] or 27.0),  # mild climatological default
        "soil_moisture_m3_m3": float(weather_agg["soil_moisture_m3_m3"] or 0.2),
        "turbidity_ntu": turbidity_ntu,
        "coliform_flag": coliform_flag,
        "ecoli_cfu_100ml": ecoli_cfu_100ml,
        "past_cases_14d": float(past_cases_14d),
        "cholera_suspect_14d": float(cholera_suspect_14d),
        "cases_per_1000_pop": cases_per_1000_pop,
    }

    # Guarantee exact schema order/coverage
    return {name: features[name] for name in FEATURE_NAMES}
