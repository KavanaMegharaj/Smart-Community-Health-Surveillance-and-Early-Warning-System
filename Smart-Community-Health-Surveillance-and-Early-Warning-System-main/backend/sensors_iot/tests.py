from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, Village
from water_quality.models import WaterSource
from sensors_iot.models import SensorNode, SensorTelemetry, SensorNodeStatus


class SensorsIoTTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.state = State.objects.create(name="Karnataka", code="KA")
        self.district = District.objects.create(name="Raichur", state=self.state, code="RC")
        self.block = Block.objects.create(name="Manvi", district=self.district, code="MV")
        self.village = Village.objects.create(
            name="Potnal",
            block=self.block,
            latitude=15.980000,
            longitude=77.050000,
            population=3800
        )
        self.water_source = WaterSource.objects.create(
            name="Community Borewell",
            source_type="BOREWELL",
            village=self.village,
            latitude=15.981000,
            longitude=77.051000
        )
        self.sensor_node = SensorNode.objects.create(
            device_id="ESP32-WQ-POTNAL-01",
            name="Potnal Borewell Probe",
            water_source=self.water_source,
            hardware_model="ESP32-WROOM-32",
            status=SensorNodeStatus.OFFLINE
        )

    def test_esp32_hardware_telemetry_ingestion(self):
        """Test API-ready ESP32 telemetry ingestion endpoint"""
        payload = {
            'device_id': 'ESP32-WQ-POTNAL-01',
            'timestamp': timezone.now().isoformat(),
            'ph': 7.45,
            'turbidity_ntu': 1.80,
            'temperature_c': 28.50,
            'battery_voltage': 4.10,
            'signal_rssi': -68
        }
        # Ingest with device auth token
        res = self.client.post(
            '/api/v1/sensors/ingest/',
            payload,
            format='json',
            HTTP_X_SENSOR_TOKEN=self.sensor_node.auth_token
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(SensorTelemetry.objects.count(), 1)

        # Verify sensor node status updated to ONLINE
        self.sensor_node.refresh_from_db()
        self.assertEqual(self.sensor_node.status, SensorNodeStatus.ONLINE)
        self.assertIsNotNone(self.sensor_node.last_telemetry_at)
        self.assertEqual(self.sensor_node.signal_rssi_dbm, -68)

    def test_unregistered_sensor_rejected(self):
        """Test unauthorized or unregistered sensor devices are rejected"""
        res = self.client.post('/api/v1/sensors/ingest/', {
            'device_id': 'UNKNOWN-DEVICE-999',
            'ph': 7.0
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)
