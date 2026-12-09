from django.test import TestCase
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, Village
from water_quality.models import WaterSource, WaterQualityMeasurement, WaterSourceType, TestMethod
from alerts.models import EarlyWarningAlert, AlertType

User = get_user_model()


class WaterQualityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.state = State.objects.create(name="Bihar", code="BR")
        self.district = District.objects.create(name="Muzaffarpur", state=self.state, code="MZ")
        self.block = Block.objects.create(name="Kanti", district=self.district, code="KT")
        self.village = Village.objects.create(
            name="Damodarpur",
            block=self.block,
            latitude=26.120000,
            longitude=85.350000,
            population=5000
        )
        self.user = User.objects.create_user(
            username="tester_officer",
            password="SecurePassword123!",
            role="HEALTH_OFFICER"
        )
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'tester_officer',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        self.water_source = WaterSource.objects.create(
            name="Market Tap Standpost",
            source_type=WaterSourceType.STANDPOST_TAP,
            village=self.village,
            latitude=26.121000,
            longitude=85.351000
        )

    def test_record_raw_water_measurement(self):
        """Test recording raw physicochemical and microbiological test results"""
        payload = {
            'water_source': str(self.water_source.id),
            'sample_timestamp': timezone.now().isoformat(),
            'data_source': 'LABORATORY',
            'test_method': TestMethod.LABORATORY_ANALYSIS,
            'ph': 7.20,
            'turbidity_ntu': 2.10,
            'tds_mg_l': 280.00,
            'residual_chlorine_mg_l': 0.20,
            'coliform_present': False,
            'e_coli_cfu_100ml': 0.00,
            'notes': 'Normal baseline parameters'
        }
        res = self.client.post('/api/v1/water/measurements/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(WaterQualityMeasurement.objects.count(), 1)
        self.assertEqual(float(res.data['ph']), 7.20)
        self.assertEqual(res.data['water_source_name'], 'Market Tap Standpost')

    def test_contamination_alert_trigger_on_coliform(self):
        """Test early warning alert triggered on bacteriological contamination"""
        payload = {
            'water_source': str(self.water_source.id),
            'sample_timestamp': timezone.now().isoformat(),
            'data_source': 'ASHA',
            'test_method': TestMethod.FIELD_TEST_KIT,
            'ph': 6.80,
            'turbidity_ntu': 15.50, # High turbidity
            'coliform_present': True, # Contamination indicator
            'h2s_vial_positive': True
        }
        res = self.client.post('/api/v1/water/measurements/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        alerts = EarlyWarningAlert.objects.filter(
            water_source=self.water_source,
            alert_type=AlertType.WATER_CONTAMINATION_EXCEEDANCE
        )
        self.assertTrue(alerts.exists())
