from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import UserRole
from locations.models import State, District, Block, PrimaryHealthCenter, Village

User = get_user_model()


class AccountsRBACAndAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create sample location hierarchy
        self.state = State.objects.create(name="West Bengal", code="WB")
        self.district = District.objects.create(name="Purba Medinipur", state=self.state, code="PM")
        self.block = Block.objects.create(name="Nandigram I", district=self.district, code="ND1")
        self.phc = PrimaryHealthCenter.objects.create(
            name="Nandigram BPHC",
            block=self.block,
            latitude=22.012500,
            longitude=87.986000
        )
        self.village = Village.objects.create(
            name="Sonachura",
            block=self.block,
            primary_health_center=self.phc,
            latitude=21.995000,
            longitude=87.974000,
            population=3500,
            is_high_risk=True
        )

        # Create Users for RBAC testing
        self.admin_user = User.objects.create_user(
            username="admin_user",
            email="admin@healthsurveillance.gov.in",
            password="SecurePassword123!",
            role=UserRole.ADMIN,
            is_staff=True
        )

        self.asha_user = User.objects.create_user(
            username="asha_worker_1",
            email="asha1@healthsurveillance.gov.in",
            password="SecurePassword123!",
            role=UserRole.ASHA_WORKER,
            employee_id="ASHA-WB-001",
            assigned_village=self.village
        )

        self.officer_user = User.objects.create_user(
            username="health_officer_1",
            email="officer1@healthsurveillance.gov.in",
            password="SecurePassword123!",
            role=UserRole.HEALTH_OFFICER,
            employee_id="HO-WB-001",
            assigned_phc=self.phc
        )

    def test_user_roles_properties(self):
        """Test helper role boolean properties"""
        self.assertTrue(self.admin_user.is_admin_role)
        self.assertFalse(self.admin_user.is_asha_worker)
        self.assertFalse(self.admin_user.is_health_officer)

        self.assertTrue(self.asha_user.is_asha_worker)
        self.assertFalse(self.asha_user.is_admin_role)

        self.assertTrue(self.officer_user.is_health_officer)
        self.assertFalse(self.officer_user.is_asha_worker)

    def test_jwt_token_obtain(self):
        """Test JWT token authentication endpoint"""
        response = self.client.post('/api/v1/auth/token/', {
            'username': 'asha_worker_1',
            'password': 'SecurePassword123!'
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertIn('user', response.data)
        self.assertEqual(response.data['user']['role'], UserRole.ASHA_WORKER)
        self.assertEqual(response.data['user']['assigned_village_name'], 'Sonachura')

    def test_current_user_profile(self):
        """Test /api/v1/auth/me/ endpoint with bearer token"""
        login_res = self.client.post('/api/v1/auth/token/', {
            'username': 'health_officer_1',
            'password': 'SecurePassword123!'
        }, format='json')
        access_token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        res = self.client.get('/api/v1/auth/me/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['username'], 'health_officer_1')
        self.assertEqual(res.data['role'], UserRole.HEALTH_OFFICER)
        self.assertEqual(res.data['assigned_phc_name'], 'Nandigram BPHC')

    def test_admin_user_management_rbac(self):
        """Test only Admin can access /api/v1/auth/users/"""
        # Unauthenticated request
        res = self.client.get('/api/v1/auth/users/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

        # ASHA worker request should be forbidden
        asha_res = self.client.post('/api/v1/auth/token/', {
            'username': 'asha_worker_1',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {asha_res.data['access']}")
        res = self.client.get('/api/v1/auth/users/')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        # Admin request should succeed
        admin_res = self.client.post('/api/v1/auth/token/', {
            'username': 'admin_user',
            'password': 'SecurePassword123!'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_res.data['access']}")
        res = self.client.get('/api/v1/auth/users/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data['results']), 3)
