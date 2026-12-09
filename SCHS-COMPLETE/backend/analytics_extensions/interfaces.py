from typing import Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class MLPredictionContract:
    """
    Standard interface contract reserved for Phase 2 ML models.
    """
    model_name: str
    target_village_id: str
    lead_time_days: int
    features_required: list
    phase_status: str = "Phase 2 ML Extension Point"


class XGBoostPredictorInterface:
    """
    Outbreak risk prediction backed by a trained XGBoost classifier
    (see analytics_extensions/ml/). Falls back to a PHASE_2_RESERVED
    response if the model artifact hasn't been trained yet
    (`python manage.py train_outbreak_risk_model`), so this endpoint never
    fabricates a prediction from an untrained model.
    """
    @classmethod
    def predict_risk(cls, village_id: str, lead_time_days: int = 7) -> Dict[str, Any]:
        from analytics_extensions.ml.model import get_model
        from analytics_extensions.ml.features import extract_village_features
        from locations.models import Village

        model = get_model()
        if model is None:
            return {
                "status": "PHASE_2_RESERVED",
                "model": "XGBoost",
                "village_id": village_id,
                "lead_time_days": lead_time_days,
                "message": (
                    "Model artifact not found. Run "
                    "'python manage.py train_outbreak_risk_model' to enable live predictions."
                ),
            }

        try:
            village = Village.objects.get(id=village_id)
        except (Village.DoesNotExist, ValueError, Exception):
            return {"status": "ERROR", "message": f"No village found with id={village_id}"}

        feature_values = extract_village_features(village)
        result = model.predict(feature_values)

        return {
            "status": "PHASE_2_ACTIVE",
            "model": "XGBoost",
            "village_id": village_id,
            "village_name": village.name,
            "lead_time_days": lead_time_days,
            "probability": result["probability"],
            "risk_level": result["risk_level"],
            "base_rate": result["base_rate"],
            "feature_values": result["feature_values"],
        }


class RandomForestPredictorInterface:
    """
    Extension interface for Random Forest baseline comparative model.
    Scheduled for implementation in Phase 2.
    """
    @classmethod
    def predict_risk(cls, village_id: str) -> Dict[str, Any]:
        return {
            "status": "PHASE_2_RESERVED",
            "model": "RandomForest",
            "village_id": village_id,
            "message": "Random Forest model inference is scheduled for Phase 2."
        }


class SHAPExplainerInterface:
    """
    Explainable AI (XAI) feature attribution via TreeSHAP, computed against
    the trained XGBoost outbreak-risk model. Given a village_id, extracts
    live features from the database and returns the per-feature SHAP
    contributions driving that village's current prediction, ranked by
    absolute impact.
    """
    @classmethod
    def explain_prediction(cls, model_name: str, instance_data: Dict[str, Any]) -> Dict[str, Any]:
        from analytics_extensions.ml.model import get_model
        from analytics_extensions.ml.features import extract_village_features
        from analytics_extensions.ml.feature_schema import FEATURE_DESCRIPTIONS
        from locations.models import Village

        model = get_model()
        if model is None:
            return {
                "status": "PHASE_2_RESERVED",
                "explainer": "TreeSHAP",
                "model": model_name,
                "message": (
                    "Model artifact not found. Run "
                    "'python manage.py train_outbreak_risk_model' to enable SHAP explanations."
                ),
            }

        village_id = instance_data.get("village_id")
        if village_id:
            try:
                village = Village.objects.get(id=village_id)
            except (Village.DoesNotExist, ValueError, Exception):
                return {"status": "ERROR", "message": f"No village found with id={village_id}"}
            feature_values = extract_village_features(village)
        else:
            # Allow direct feature_dict input for ad-hoc "what-if" exploration.
            feature_values = instance_data.get("features")
            if not feature_values:
                return {
                    "status": "ERROR",
                    "message": "Provide either 'village_id' or a 'features' dict.",
                }

        result = model.predict(feature_values)
        drivers = [
            {**d, "description": FEATURE_DESCRIPTIONS.get(d["feature"], "")}
            for d in result["top_drivers"]
        ]

        return {
            "status": "PHASE_2_ACTIVE",
            "explainer": "TreeSHAP",
            "model": model_name,
            "probability": result["probability"],
            "risk_level": result["risk_level"],
            "base_rate": result["base_rate"],
            "top_drivers": drivers,
        }


class UncertaintyEstimatorInterface:
    """
    Extension interface for Conformal Prediction / Bayesian Uncertainty Estimation.
    Scheduled for implementation in Phase 2.
    """
    @classmethod
    def estimate_confidence(cls, prediction_id: str) -> Dict[str, Any]:
        return {
            "status": "PHASE_2_RESERVED",
            "method": "Conformal Prediction / Monte Carlo Dropout",
            "message": "Uncertainty intervals and calibration scheduled for Phase 2."
        }


class CounterfactualExplainerInterface:
    """
    Extension interface for 'What-if' counterfactual explanations (e.g. DiCE).
    Scheduled for implementation in Phase 2.
    """
    @classmethod
    def generate_counterfactuals(cls, village_id: str, desired_risk_level: str) -> Dict[str, Any]:
        return {
            "status": "PHASE_2_RESERVED",
            "framework": "DiCE / Genetic Search",
            "desired_target": desired_risk_level,
            "message": "Counterfactual 'what-if' generation scheduled for Phase 2."
        }


class InterventionRecommendationInterface:
    """
    Extension interface for Actionable Public Health Intervention Recommendations.
    Scheduled for implementation in Phase 2.
    """
    @classmethod
    def recommend_interventions(cls, village_id: str) -> Dict[str, Any]:
        return {
            "status": "PHASE_2_RESERVED",
            "module": "Prescriptive Public Health Engine",
            "message": "Decision support and targeted interventions scheduled for Phase 2."
        }


class LeadTimeEvaluatorInterface:
    """
    Extension interface for evaluating early warning lead-time horizons (3-day, 7-day, 14-day).
    Scheduled for implementation in Phase 2.
    """
    @classmethod
    def evaluate_lead_time(cls, evaluation_window_days: int) -> Dict[str, Any]:
        return {
            "status": "PHASE_2_RESERVED",
            "window_days": evaluation_window_days,
            "message": "Lead-time evaluation benchmarks scheduled for Phase 2."
        }
