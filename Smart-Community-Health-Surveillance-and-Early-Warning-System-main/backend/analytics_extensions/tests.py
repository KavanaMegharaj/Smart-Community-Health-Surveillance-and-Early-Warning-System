from decimal import Decimal
from datetime import date

from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from analytics_extensions.interfaces import (
    XGBoostPredictorInterface,
    RandomForestPredictorInterface,
    SHAPExplainerInterface
)
from analytics_extensions.ml.model import get_model
from analytics_extensions.ml.features import extract_village_features
from locations.models import State, District, Block, Village
from surveillance.models import HealthCaseReport, AgeGroup, Gender

User = get_user_model()


class AnalyticsExtensionsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="analyst_user",
            password="SecurePassword123!",
            role="HEALTH_OFFICER"
        )
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'analyst_user',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        state = State.objects.create(name="Karnataka", code="KA")
        district = District.objects.create(name="Test District", state=state, code="TD")
        block = Block.objects.create(name="Test Block", district=district, code="TB")
        self.village = Village.objects.create(
            name="Test Village", block=block, latitude=Decimal("12.9"), longitude=Decimal("77.5"),
            population=1000,
        )

    def _model_available(self):
        return get_model() is not None

    def test_extensions_registry_endpoint(self):
        """Registry reflects whichever phase is actually active on disk."""
        res = self.client.get('/api/v1/analytics/extensions/status/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn(res.data['phase'], ['PHASE_1_FOUNDATION', 'PHASE_2_ACTIVE'])
        self.assertIn('available_extension_contracts', res.data)
        self.assertEqual(len(res.data['available_extension_contracts']), 7)

    def test_feature_extraction_shape(self):
        """Feature extraction always returns the full 9-feature schema, even for a bare village."""
        features = extract_village_features(self.village)
        self.assertEqual(len(features), 9)
        self.assertIn("past_cases_14d", features)

    def test_xgboost_and_shap_pipeline_if_model_trained(self):
        """
        If a model artifact exists (run `python manage.py train_outbreak_risk_model`
        to create one), the live prediction + SHAP endpoints should return
        PHASE_2_ACTIVE with a well-formed response. If no artifact exists yet,
        both interfaces must gracefully degrade to PHASE_2_RESERVED rather
        than erroring or fabricating a result.
        """
        HealthCaseReport.objects.create(
            village=self.village, age_group=AgeGroup.AGE_15_49, gender=Gender.MALE,
            onset_date=date.today(), watery_diarrhea_cholera_suspect=True,
        )

        xgb_resp = XGBoostPredictorInterface.predict_risk(str(self.village.id), 7)
        shap_resp = SHAPExplainerInterface.explain_prediction(
            "XGBoost", {"village_id": str(self.village.id)}
        )

        if self._model_available():
            self.assertEqual(xgb_resp['status'], 'PHASE_2_ACTIVE')
            self.assertIn('probability', xgb_resp)
            self.assertIn('risk_level', xgb_resp)
            self.assertEqual(shap_resp['status'], 'PHASE_2_ACTIVE')
            self.assertTrue(len(shap_resp['top_drivers']) > 0)
        else:
            self.assertEqual(xgb_resp['status'], 'PHASE_2_RESERVED')
            self.assertEqual(shap_resp['status'], 'PHASE_2_RESERVED')

    def test_unimplemented_phase3_interfaces_stay_reserved(self):
        """Modules not yet built (Random Forest baseline) must never fabricate output."""
        rf_resp = RandomForestPredictorInterface.predict_risk("test-village-id")
        self.assertEqual(rf_resp['status'], 'PHASE_2_RESERVED')

    def test_risk_api_endpoint(self):
        """GET /api/v1/analytics/extensions/risk/<village_id>/ end-to-end."""
        res = self.client.get(f'/api/v1/analytics/extensions/risk/{self.village.id}/')
        if self._model_available():
            self.assertEqual(res.status_code, status.HTTP_200_OK)
            self.assertIn('risk_level', res.data)
            self.assertIn('top_drivers', res.data)
        else:
            self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
