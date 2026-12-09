from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, Village
from water_quality.models import WaterSource, WaterQualityMeasurement
from sensors_iot.models import SensorNode, SensorNodeStatus
from data_quality.models import DataQualityAuditLog, QualityIssueType
from data_quality.services import DataQualityEngine

User = get_user_model()


class DataQualityEngineTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.state = State.objects.create(name="Punjab", code="PB")
        self.district = District.objects.create(name="Bathinda", state=self.state, code="BT")
        self.block = Block.objects.create(name="Talwandi Sabo", district=self.district, code="TS")
        self.village = Village.objects.create(
            name="Singo",
            block=self.block,
            latitude=29.980000,
            longitude=75.020000,
            population=3100
        )
        self.water_source = WaterSource.objects.create(
            name="Canal Supply Point",
            source_type="RIVER_CANAL",
            village=self.village,
            latitude=29.981000,
            longitude=75.021000
        )
        self.admin_user = User.objects.create_user(
            username="admin_quality",
            password="SecurePassword123!",
            role="ADMIN",
            is_staff=True
        )
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'admin_quality',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

    def test_water_measurement_range_validation(self):
        """Test physical limits validation on water parameters"""
        # Create an out-of-range measurement (e.g. pH = 18.5 which is physically impossible)
        measurement = WaterQualityMeasurement.objects.create(
            water_source=self.water_source,
            sample_timestamp=timezone.now(),
            ph=18.50, # Invalid pH > 14
            turbidity_ntu=3.20,
            tds_mg_l=300.00
        )
        issues = DataQualityEngine.validate_water_measurement(measurement)
        self.assertEqual(len(issues), 1)
        self.assertEqual(issues[0].issue_type, QualityIssueType.OUT_OF_RANGE_VALUE)
        self.assertEqual(issues[0].details['field'], 'ph')

    def test_sensor_fleet_staleness_detection(self):
        """Test detection of stale sensor nodes (>24h without heartbeat)"""
        stale_time = timezone.now() - timedelta(hours=36)
        SensorNode.objects.create(
            device_id="ESP32-STALE-001",
            name="Stale Node",
            water_source=self.water_source,
            status=SensorNodeStatus.ONLINE,
            last_telemetry_at=stale_time
        )
        audit_res = DataQualityEngine.check_sensor_fleet_health()
        self.assertEqual(audit_res['offline_or_stale_nodes'], 1)
        self.assertEqual(audit_res['new_stale_alerts_created'], 1)
        
        # Verify node updated to OFFLINE
        node = SensorNode.objects.get(device_id="ESP32-STALE-001")
        self.assertEqual(node.status, SensorNodeStatus.OFFLINE)

    def test_data_quality_summary_endpoint(self):
        """Test GET /api/v1/data-quality/summary/ endpoint"""
        res = self.client.get('/api/v1/data-quality/summary/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('data_completeness_percentage', res.data)
        self.assertIn('sensor_fleet_health', res.data)
        self.assertIn('dataset_counts', res.data)

    def test_run_audit_endpoint(self):
        """Test POST /api/v1/data-quality/run-audit/ endpoint"""
        res = self.client.post('/api/v1/data-quality/run-audit/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'AUDIT_COMPLETED')
