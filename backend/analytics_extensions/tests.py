from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from analytics_extensions.interfaces import (
    XGBoostPredictorInterface,
    RandomForestPredictorInterface,
    SHAPExplainerInterface
)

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

    def test_extensions_registry_endpoint(self):
        """Test status endpoint returns contracts without fabricated AI predictions"""
        res = self.client.get('/api/v1/analytics/extensions/status/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['phase'], 'PHASE_1_FOUNDATION')
        self.assertIn('available_extension_contracts', res.data)
        self.assertEqual(len(res.data['available_extension_contracts']), 7)

    def test_interface_stubs_contract(self):
        """Test Python interfaces return Phase 2 reserved responses"""
        xgb_resp = XGBoostPredictorInterface.predict_risk("test-village-id", 7)
        self.assertEqual(xgb_resp['status'], 'PHASE_2_RESERVED')
        self.assertEqual(xgb_resp['model'], 'XGBoost')

        rf_resp = RandomForestPredictorInterface.predict_risk("test-village-id")
        self.assertEqual(rf_resp['status'], 'PHASE_2_RESERVED')

        shap_resp = SHAPExplainerInterface.explain_prediction("XGBoost", {})
        self.assertEqual(shap_resp['status'], 'PHASE_2_RESERVED')
