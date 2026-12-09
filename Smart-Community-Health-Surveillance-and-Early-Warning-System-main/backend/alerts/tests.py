from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, Village
from alerts.models import EarlyWarningAlert, AlertType, AlertSeverity, AlertStatus

User = get_user_model()


class AlertsWorkflowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.state = State.objects.create(name="Rajasthan", code="RJ")
        self.district = District.objects.create(name="Barmer", state=self.state, code="BM")
        self.block = Block.objects.create(name="Sheo", district=self.district, code="SH")
        self.village = Village.objects.create(
            name="Nimbla",
            block=self.block,
            latitude=26.150000,
            longitude=71.200000,
            population=1800
        )
        self.health_officer = User.objects.create_user(
            username="dr_sharma",
            password="SecurePassword123!",
            role="HEALTH_OFFICER"
        )
        self.asha_worker = User.objects.create_user(
            username="asha_nimbla",
            password="SecurePassword123!",
            role="ASHA_WORKER"
        )
        self.alert = EarlyWarningAlert.objects.create(
            alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER,
            severity=AlertSeverity.HIGH,
            title="Rapid Diarrheal Surge in Nimbla",
            description="5 acute cases reported within 48 hours.",
            village=self.village,
            status=AlertStatus.ACTIVE
        )

    def test_health_officer_alert_workflow(self):
        """Test health officer acknowledging and resolving an early warning alert"""
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'dr_sharma',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        # 1. Acknowledge alert
        ack_res = self.client.post(f'/api/v1/alerts/{self.alert.id}/acknowledge/')
        self.assertEqual(ack_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ack_res.data['status'], AlertStatus.ACKNOWLEDGED)
        self.assertEqual(ack_res.data['acknowledged_by_name'], 'dr_sharma')

        # 2. Resolve alert with notes
        resolve_res = self.client.post(f'/api/v1/alerts/{self.alert.id}/resolve/', {
            'resolution_notes': 'Rapid Response Medical Team deployed. Chlorine tablets distributed; handpump chlorinated.'
        }, format='json')
        self.assertEqual(resolve_res.status_code, status.HTTP_200_OK)
        self.assertEqual(resolve_res.data['status'], AlertStatus.RESOLVED)
        self.assertEqual(resolve_res.data['resolved_by_name'], 'dr_sharma')
