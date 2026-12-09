from unittest.mock import patch
from django.test import TestCase
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, Village
from weather.models import WeatherRecord
from weather.services.open_meteo import OpenMeteoService
from alerts.models import EarlyWarningAlert, AlertType

User = get_user_model()


class WeatherServiceTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.state = State.objects.create(name="Assam", code="AS")
        self.district = District.objects.create(name="Dhubri", state=self.state, code="DH")
        self.block = Block.objects.create(name="Golakganj", district=self.district, code="GG")
        self.village = Village.objects.create(
            name="Kalarbandha",
            block=self.block,
            latitude=26.050000,
            longitude=89.980000,
            population=2900,
            is_high_risk=True
        )
        self.user = User.objects.create_user(
            username="officer_dhubri",
            password="SecurePassword123!",
            role="HEALTH_OFFICER"
        )
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'officer_dhubri',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

    @patch('requests.get')
    def test_fetch_weather_success_and_caching(self, mock_get):
        """Test Open-Meteo response parsing and PostgreSQL caching"""
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "latitude": 26.05,
            "longitude": 89.98,
            "elevation": 35.0,
            "current": {
                "time": "2026-08-25T12:00",
                "temperature_2m": 29.4,
                "relative_humidity_2m": 82.0,
                "precipitation": 4.5,
                "rain": 4.5,
                "surface_pressure": 1008.2,
                "wind_speed_10m": 12.6
            },
            "hourly": {
                "soil_temperature_0cm": [27.8],
                "soil_moisture_0_to_1cm": [0.385]
            },
            "daily": {
                "precipitation_sum": [15.0]
            }
        }

        result = OpenMeteoService.fetch_weather_for_village(self.village, cache_to_db=True)
        self.assertTrue(result['success'])
        self.assertEqual(result['village_name'], 'Kalarbandha')
        self.assertEqual(float(result['current']['temperature_c']), 29.4)
        
        # Verify cached record in PostgreSQL
        record = WeatherRecord.objects.filter(village=self.village).first()
        self.assertIsNotNone(record)
        self.assertEqual(float(record.temperature_c), 29.4)
        self.assertEqual(float(record.precipitation_mm), 4.5)

    @patch('requests.get')
    def test_extreme_precipitation_alert_trigger(self, mock_get):
        """Test flood risk alert created when 24h precipitation exceeds 50mm"""
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "latitude": 26.05,
            "longitude": 89.98,
            "current": {
                "time": "2026-08-25T12:00",
                "temperature_2m": 25.0,
                "relative_humidity_2m": 95.0,
                "precipitation": 65.0,
                "rain": 65.0,
                "surface_pressure": 998.0,
                "wind_speed_10m": 35.0
            },
            "hourly": {},
            "daily": {
                "precipitation_sum": [68.5] # Extreme rainfall > 50mm
            }
        }

        OpenMeteoService.fetch_weather_for_village(self.village, cache_to_db=True)

        alerts = EarlyWarningAlert.objects.filter(
            village=self.village,
            alert_type=AlertType.EXTREME_WEATHER_FLOOD_RISK
        )
        self.assertTrue(alerts.exists())
        self.assertEqual(alerts.first().severity, 'HIGH')

    @patch('requests.get')
    def test_live_weather_api_endpoint(self, mock_get):
        """Test GET /api/v1/weather/live/ endpoint"""
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "current": {
                "temperature_2m": 30.1,
                "relative_humidity_2m": 75.0,
                "precipitation": 0.0,
                "rain": 0.0,
                "surface_pressure": 1010.0,
                "wind_speed_10m": 8.0
            },
            "hourly": {},
            "daily": {}
        }

        res = self.client.get(f'/api/v1/weather/live/?village_id={self.village.id}')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['village_name'], 'Kalarbandha')

    def test_weather_history_endpoint(self):
        """Test GET /api/v1/weather/history/ endpoint"""
        WeatherRecord.objects.create(
            village=self.village,
            recorded_at=timezone.now(),
            temperature_c=28.5,
            relative_humidity_percent=80.0,
            precipitation_mm=2.0
        )
        res = self.client.get(f'/api/v1/weather/history/?village_id={self.village.id}&days=7')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['total_records'], 1)
