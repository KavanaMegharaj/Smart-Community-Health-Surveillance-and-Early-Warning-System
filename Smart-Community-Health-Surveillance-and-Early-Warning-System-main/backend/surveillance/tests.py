from datetime import date, timedelta
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, PrimaryHealthCenter, Village
from water_quality.models import WaterSource, WaterSourceType
from surveillance.models import HealthCaseReport, AgeGroup, Gender, CaseSeverity, CaseStatus
from alerts.models import EarlyWarningAlert, AlertType

User = get_user_model()


class SurveillanceTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        
        self.state = State.objects.create(name="Karnataka", code="KA")
        self.district = District.objects.create(name="Chitradurga", state=self.state, code="533")
        self.block = Block.objects.create(name="Hiriyur", district=self.district, code="5403")
        self.phc = PrimaryHealthCenter.objects.create(name="Dharmapura PHC", block=self.block)
        self.village = Village.objects.create(
            name="Dharmapura",
            block=self.block,
            primary_health_center=self.phc,
            census_village_code="603230",
            latitude=13.882000,
            longitude=76.712000,
            population=8450
        )
        self.water_source = WaterSource.objects.create(
            name="Dharmapura Community Borewell",
            source_type=WaterSourceType.BOREWELL,
            village=self.village,
            latitude=13.882500,
            longitude=76.712500
        )
        
        # ASHA user
        self.asha_user = User.objects.create_user(
            username="asha_dharmapura",
            password="SecurePassword123!",
            role="ASHA_WORKER",
            assigned_village=self.village
        )

        # Health Officer user
        self.officer_user = User.objects.create_user(
            username="officer_chitradurga",
            password="SecurePassword123!",
            role="HEALTH_OFFICER",
            assigned_phc=self.phc
        )

        # Admin user
        self.admin_user = User.objects.create_user(
            username="admin_surveillance",
            password="SecurePassword123!",
            role="ADMIN"
        )
        self.client.force_authenticate(user=self.asha_user)

    def test_submit_syndromic_health_case(self):
        """Test ASHA worker submitting privacy-conscious syndromic case report"""
        payload = {
            'age_group': AgeGroup.AGE_0_4,
            'gender': Gender.FEMALE,
            'village': str(self.village.id),
            'acute_diarrhea': True,
            'watery_diarrhea_cholera_suspect': False,
            'severe_vomiting': True,
            'dehydration_level': 'MILD',
            'suspected_water_source': str(self.water_source.id),
            'onset_date': str(date.today() - timedelta(days=1)),
            'severity': CaseSeverity.MODERATE,
            'treatment_notes': 'Oral Rehydration Salts administered'
        }
        res = self.client.post('/api/v1/surveillance/cases/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['village_name'], 'Dharmapura')
        self.assertEqual(res.data['district_name'], 'Chitradurga')
        self.assertEqual(res.data['block_name'], 'Hiriyur')
        self.assertEqual(res.data['reported_by_name'], 'asha_dharmapura')
        self.assertEqual(HealthCaseReport.objects.count(), 1)

    def test_cross_role_visibility_and_officer_review_action(self):
        """Test cross-role workflow: ASHA submits -> Officer sees in feed -> Officer updates status"""
        # 1. ASHA submits case
        case = HealthCaseReport.objects.create(
            age_group=AgeGroup.AGE_15_49,
            gender=Gender.MALE,
            village=self.village,
            acute_diarrhea=True,
            watery_diarrhea_cholera_suspect=True,
            dehydration_level='SEVERE',
            severity=CaseSeverity.CRITICAL,
            case_status=CaseStatus.SUSPECTED,
            reported_by=self.asha_user,
            onset_date=date.today(),
            treatment_notes="Field referral initiated."
        )

        # 2. Health Officer queries recent cases with district and block filters
        self.client.force_authenticate(user=self.officer_user)
        res = self.client.get(f'/api/v1/surveillance/cases/?district_id={self.district.id}&block_id={self.block.id}')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['id'], str(case.id))
        self.assertEqual(results[0]['village_name'], 'Dharmapura')
        self.assertEqual(results[0]['reported_by_name'], 'asha_dharmapura')

        # 3. Health Officer performs status update / review action
        update_res = self.client.post(
            f'/api/v1/surveillance/cases/{case.id}/update-status/',
            {
                'case_status': CaseStatus.CONFIRMED,
                'treatment_notes': 'Admitted to Chitradurga District Hospital. IV Ringer Lactate given.'
            },
            format='json'
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(update_res.data['case_status'], 'CONFIRMED')
        self.assertIn('Chitradurga District Hospital', update_res.data['treatment_notes'])

        # 4. Admin queries surveillance feed
        self.client.force_authenticate(user=self.admin_user)
        admin_res = self.client.get('/api/v1/surveillance/cases/')
        self.assertEqual(admin_res.status_code, status.HTTP_200_OK)
        admin_results = admin_res.data.get('results', admin_res.data)
        self.assertEqual(len(admin_results), 1)
        self.assertEqual(admin_results[0]['case_status'], 'CONFIRMED')

    def test_outbreak_cluster_alert_trigger(self):
        """Test automatic outbreak cluster alert generation upon cholera suspect clustering"""
        # Submit 2 cholera suspect cases in same village
        for i in range(2):
            self.client.post('/api/v1/surveillance/cases/', {
                'age_group': AgeGroup.AGE_15_49,
                'gender': Gender.MALE,
                'village': str(self.village.id),
                'acute_diarrhea': True,
                'watery_diarrhea_cholera_suspect': True,
                'dehydration_level': 'SEVERE',
                'suspected_water_source': str(self.water_source.id),
                'onset_date': str(date.today()),
                'severity': CaseSeverity.CRITICAL
            }, format='json')

        # Check alert creation
        alerts = EarlyWarningAlert.objects.filter(
            village=self.village,
            alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER
        )
        self.assertTrue(alerts.exists())
        self.assertEqual(alerts.first().severity, 'CRITICAL')

    def test_surveillance_analytics_endpoint(self):
        """Test epidemiological surveillance aggregation endpoint"""
        HealthCaseReport.objects.create(
            age_group=AgeGroup.AGE_0_4,
            gender=Gender.FEMALE,
            village=self.village,
            acute_diarrhea=True,
            typhoid_fever=False,
            onset_date=date.today()
        )
        res = self.client.get('/api/v1/surveillance/analytics/?days=30')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['total_cases'], 1)
        self.assertEqual(res.data['symptoms']['acute_diarrhea'], 1)
