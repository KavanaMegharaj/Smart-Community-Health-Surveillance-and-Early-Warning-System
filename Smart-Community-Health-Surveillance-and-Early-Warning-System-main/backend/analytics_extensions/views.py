from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from analytics_extensions.interfaces import (
    XGBoostPredictorInterface,
    RandomForestPredictorInterface,
    SHAPExplainerInterface,
    UncertaintyEstimatorInterface,
    CounterfactualExplainerInterface,
    InterventionRecommendationInterface,
    LeadTimeEvaluatorInterface
)
from analytics_extensions.ml.model import get_model


class VillageOutbreakRiskView(APIView):
    """
    GET /api/v1/analytics/extensions/risk/<village_id>/?lead_time_days=7

    Live XGBoost outbreak-risk prediction + TreeSHAP explanation for one
    village, computed from real weather / water-quality / surveillance
    records currently in the database.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, village_id):
        lead_time_days = int(request.query_params.get("lead_time_days", 7))
        prediction = XGBoostPredictorInterface.predict_risk(
            village_id=village_id, lead_time_days=lead_time_days
        )
        if prediction.get("status") == "ERROR":
            return Response(prediction, status=status.HTTP_404_NOT_FOUND)
        if prediction.get("status") == "PHASE_2_RESERVED":
            return Response(prediction, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        explanation = SHAPExplainerInterface.explain_prediction(
            model_name="XGBoost", instance_data={"village_id": village_id}
        )
        prediction["top_drivers"] = explanation.get("top_drivers", [])
        return Response(prediction)


class MLExtensionsRegistryView(APIView):
    """
    Phase 2 ML & XAI Extension Points Registry.
    XGBoost + SHAP are now live (model trained via
    `train_outbreak_risk_model`); remaining modules stay Phase 3 stubs
    until they're implemented, and never fabricate output in the meantime.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        ml_active = get_model() is not None
        return Response({
            "phase": "PHASE_2_ACTIVE" if ml_active else "PHASE_1_FOUNDATION",
            "ml_status": (
                "XGBoost outbreak-risk model is trained and serving live predictions."
                if ml_active else
                "Phase 2 ML integration ready, but no trained model artifact found yet."
            ),
            "available_extension_contracts": [
                {
                    "module": "XGBoost Early Warning",
                    "interface": "XGBoostPredictorInterface",
                    "scheduled_phase": "Phase 2",
                    "status": "ACTIVE" if ml_active else "RESERVED",
                    "features": ["rainfall_7d_mm", "temp_mean_c", "soil_moisture_m3_m3", "turbidity_ntu", "coliform_flag", "ecoli_cfu_100ml", "past_cases_14d", "cholera_suspect_14d", "cases_per_1000_pop"]
                },
                {
                    "module": "Random Forest Baseline",
                    "interface": "RandomForestPredictorInterface",
                    "scheduled_phase": "Phase 3",
                    "status": "RESERVED",
                    "features": ["environmental_features", "water_quality_features", "case_aggregates"]
                },
                {
                    "module": "SHAP Explainability (XAI)",
                    "interface": "SHAPExplainerInterface",
                    "scheduled_phase": "Phase 2",
                    "status": "ACTIVE" if ml_active else "RESERVED",
                    "method": "TreeSHAP Local & Global Feature Attribution"
                },
                {
                    "module": "Uncertainty Estimation",
                    "interface": "UncertaintyEstimatorInterface",
                    "scheduled_phase": "Phase 3",
                    "status": "RESERVED",
                    "method": "Conformal Prediction Prediction Intervals"
                },
                {
                    "module": "Counterfactual Explanations",
                    "interface": "CounterfactualExplainerInterface",
                    "scheduled_phase": "Phase 3",
                    "status": "RESERVED",
                    "method": "DiCE What-If Actionable Recourses"
                },
                {
                    "module": "Intervention Recommendations",
                    "interface": "InterventionRecommendationInterface",
                    "scheduled_phase": "Phase 3",
                    "status": "RESERVED",
                    "actions": ["Chlorination", "Boil Water Advisory", "Medical Camp", "Tube Well Repair"]
                },
                {
                    "module": "Lead-Time Evaluation",
                    "interface": "LeadTimeEvaluatorInterface",
                    "scheduled_phase": "Phase 3",
                    "status": "RESERVED",
                    "evaluation_horizons": ["3-Day", "7-Day", "14-Day"]
                }
            ]
        })
