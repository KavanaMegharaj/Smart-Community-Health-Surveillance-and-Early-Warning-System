"""
Thin wrapper around an XGBoost classifier + SHAP TreeExplainer for the
village-level outbreak-risk model. Keeping this as one class means the
Django views never touch xgboost/shap APIs directly.
"""
import os
import joblib
import numpy as np
import xgboost as xgb
import shap

from .feature_schema import FEATURE_NAMES, risk_level_from_probability

MODEL_DIR = os.path.join(os.path.dirname(__file__), "model_artifacts")
MODEL_PATH = os.path.join(MODEL_DIR, "xgb_outbreak_risk.joblib")


class OutbreakRiskModel:
    def __init__(self, booster: xgb.XGBClassifier):
        self.booster = booster
        self._explainer = shap.TreeExplainer(self.booster)

    @classmethod
    def train(cls, X, y):
        model = xgb.XGBClassifier(
            n_estimators=200,
            max_depth=4,
            learning_rate=0.08,
            subsample=0.85,
            colsample_bytree=0.85,
            eval_metric="logloss",
            random_state=42,
        )
        model.fit(X, y)
        return cls(model)

    def save(self, path: str = MODEL_PATH):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump(self.booster, path)

    @classmethod
    def load(cls, path: str = MODEL_PATH):
        booster = joblib.load(path)
        return cls(booster)

    @staticmethod
    def exists(path: str = MODEL_PATH) -> bool:
        return os.path.exists(path)

    def predict(self, feature_dict: dict) -> dict:
        """
        feature_dict must contain exactly FEATURE_NAMES keys.
        Returns probability, risk level, and per-feature SHAP contributions
        sorted by absolute impact (most influential first).
        """
        x = np.array([[feature_dict[name] for name in FEATURE_NAMES]], dtype=np.float32)
        probability = float(self.booster.predict_proba(x)[0, 1])

        shap_values = self._explainer.shap_values(x)
        # shap_values shape: (1, n_features) for binary XGBClassifier
        contribs = shap_values[0] if shap_values.ndim == 2 else shap_values[0, :, 1]
        base_value = self._explainer.expected_value
        if isinstance(base_value, (list, np.ndarray)):
            base_value = float(base_value[-1])

        drivers = sorted(
            [
                {
                    "feature": name,
                    "value": round(float(feature_dict[name]), 3),
                    "shap_value": round(float(contribs[i]), 4),
                    "direction": "increases_risk" if contribs[i] > 0 else "decreases_risk",
                }
                for i, name in enumerate(FEATURE_NAMES)
            ],
            key=lambda d: abs(d["shap_value"]),
            reverse=True,
        )

        return {
            "probability": round(probability, 4),
            "risk_level": risk_level_from_probability(probability),
            "base_rate": round(float(base_value), 4),
            "feature_values": feature_dict,
            "top_drivers": drivers,
        }


_cached_model = None


def get_model() -> "OutbreakRiskModel | None":
    """Lazy-loads and caches the trained model at process level."""
    global _cached_model
    if _cached_model is None and OutbreakRiskModel.exists():
        _cached_model = OutbreakRiskModel.load()
    return _cached_model
