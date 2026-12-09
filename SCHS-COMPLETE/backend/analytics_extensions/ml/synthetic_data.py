"""
Synthetic, domain-informed training data generator for the Phase 2
outbreak-risk model.

WHY SYNTHETIC DATA (be upfront about this — including to a mentor/interviewer):
This is a final-year academic project for a single district-level deployment
that has been live for weeks, not years. There is no multi-year, labeled,
ground-truth "outbreak / no-outbreak" dataset for these villages to train on
— real waterborne-outbreak datasets with that kind of labeling essentially
don't exist in the public domain at village granularity.

Rather than fabricate a fake "real" dataset, this module generates a large
synthetic dataset whose feature/label relationship follows established
epidemiological risk factors for waterborne disease (WHO/CDC guidance:
heavy rainfall -> runoff contamination, high turbidity, bacteriological
positivity, and rising case counts are the accepted leading indicators of
cholera/diarrheal outbreaks). Gaussian noise is added so the relationship
isn't a trivial deterministic rule the model just memorizes.

This keeps the ML pipeline (feature engineering -> training -> XGBoost ->
SHAP -> API -> UI) fully real and functional today, while making it a
drop-in replacement: the moment the district accumulates real historical
case + water + weather + confirmed-outbreak data, `train_outbreak_risk_model`
can be pointed at a real queryset instead of this generator with zero
changes to the rest of the pipeline.
"""
import numpy as np

from .feature_schema import FEATURE_NAMES

RANDOM_SEED = 42


def _sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def generate_training_data(n_samples: int = 6000, seed: int = RANDOM_SEED):
    """
    Returns (X, y) where X is an (n_samples, len(FEATURE_NAMES)) float array
    and y is a binary label: 1 = outbreak materializes within the next 7
    days, 0 = it does not.
    """
    rng = np.random.default_rng(seed)

    rainfall_7d_mm = rng.gamma(shape=2.0, scale=15.0, size=n_samples)          # 0 - ~150mm, right-skewed
    temp_mean_c = rng.normal(loc=27.0, scale=3.5, size=n_samples).clip(15, 42)
    soil_moisture = rng.beta(2, 3, size=n_samples)                             # 0-1
    turbidity_ntu = rng.gamma(shape=1.5, scale=6.0, size=n_samples)            # 0 - ~60 NTU
    coliform_flag = rng.binomial(1, p=_sigmoid((turbidity_ntu - 10) / 8.0))
    ecoli_cfu = rng.gamma(shape=1.2, scale=8.0, size=n_samples) * coliform_flag
    past_cases_14d = rng.poisson(lam=1.5 + rainfall_7d_mm / 40.0, size=n_samples).astype(float)
    cholera_suspect_14d = np.minimum(
        past_cases_14d, rng.poisson(lam=0.3 + coliform_flag * 0.8, size=n_samples).astype(float)
    )
    population = rng.integers(300, 6000, size=n_samples)
    cases_per_1000_pop = (past_cases_14d / population) * 1000.0

    X = np.column_stack([
        rainfall_7d_mm,
        temp_mean_c,
        soil_moisture,
        turbidity_ntu,
        coliform_flag,
        ecoli_cfu,
        past_cases_14d,
        cholera_suspect_14d,
        cases_per_1000_pop,
    ])
    assert X.shape[1] == len(FEATURE_NAMES)

    # Domain-informed latent risk score (standardized-ish weighted sum),
    # loosely reflecting WHO leading indicators for waterborne outbreaks.
    z = (
        0.028 * rainfall_7d_mm
        + 0.05 * (temp_mean_c - 27.0)
        + 1.6 * soil_moisture
        + 0.05 * turbidity_ntu
        + 1.4 * coliform_flag
        + 0.02 * ecoli_cfu
        + 0.35 * past_cases_14d
        + 0.9 * cholera_suspect_14d
        + 0.15 * cases_per_1000_pop
        - 4.2  # intercept, keeps base rate low (most village-weeks are fine)
    )
    z += rng.normal(0, 0.9, size=n_samples)  # noise so it's learnable, not a lookup table
    p_outbreak = _sigmoid(z)
    y = rng.binomial(1, p_outbreak)

    return X.astype(np.float32), y.astype(np.int32)
