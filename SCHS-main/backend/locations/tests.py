from django.test import TestCase
from django.db.utils import IntegrityError
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from locations.models import State, District, Block, PrimaryHealthCenter, FacilityType, Village
from common.models import DataSource

User = get_user_model()


class LocationHierarchyKarnatakaTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create user and authenticate
        self.test_user = User.objects.create_user(
            username="karnataka_officer",
            password="SecurePassword123!",
            role="HEALTH_OFFICER"
        )
        self.client.force_authenticate(user=self.test_user)

        # Create Karnataka State with documented provenance
        self.karnataka = State.objects.create(
            name="Karnataka",
            code="KA",
            data_source=DataSource.LG_DIRECTORY,
            source_reference="https://lgdirectory.gov.in (LGD State Code: 29)",
            provenance_metadata={
                "source_name": "Local Government Directory (LGD), MoPR",
                "census_code": "29",
                "retrieval_date": "2026-08-25"
            },
            is_demo_data=False
        )

        # Create District: Chitradurga
        self.chitradurga = District.objects.create(
            name="Chitradurga",
            state=self.karnataka,
            code="533",
            latitude=14.225100,
            longitude=76.398000,
            data_source=DataSource.LG_DIRECTORY,
            is_demo_data=False
        )

        # Create District: Raichur
        self.raichur = District.objects.create(
            name="Raichur",
            state=self.karnataka,
            code="546",
            latitude=16.212000,
            longitude=77.343900,
            data_source=DataSource.LG_DIRECTORY,
            is_demo_data=False
        )

        # Create Block/Taluk: Hiriyur under Chitradurga
        self.hiriyur = Block.objects.create(
            name="Hiriyur",
            district=self.chitradurga,
            code="5403",
            data_source=DataSource.LG_DIRECTORY,
            is_demo_data=False
        )

        # Create Block/Taluk: Manvi under Raichur
        self.manvi = Block.objects.create(
            name="Manvi",
            district=self.raichur,
            code="5533",
            data_source=DataSource.LG_DIRECTORY,
            is_demo_data=False
        )

        # Create Village: Dharmapura under Hiriyur, Chitradurga
        self.dharmapura = Village.objects.create(
            name="Dharmapura",
            block=self.hiriyur,
            census_village_code="603230",
            latitude=13.882000,
            longitude=76.712000,
            population=8450,
            is_high_risk=False,
            data_source=DataSource.CENSUS,
            is_demo_data=False
        )

        # Create Village: Kallur under Manvi, Raichur
        self.kallur = Village.objects.create(
            name="Kallur",
            block=self.manvi,
            census_village_code="601245",
            latitude=15.981000,
            longitude=77.025000,
            population=7420,
            is_high_risk=False,
            data_source=DataSource.CENSUS,
            is_demo_data=False
        )

        # Create Isolated Demo State (West Bengal)
        self.demo_state = State.objects.create(
            name="West Bengal",
            code="WB",
            is_demo_data=True
        )
        self.demo_district = District.objects.create(
            name="Paschim Medinipur",
            state=self.demo_state,
            code="PS",
            is_demo_data=True
        )

    def test_karnataka_hierarchy_relational_integrity(self):
        """Test State -> District -> Block -> Village foreign keys"""
        self.assertEqual(self.chitradurga.state.name, "Karnataka")
        self.assertEqual(self.hiriyur.district.name, "Chitradurga")
        self.assertEqual(self.dharmapura.block.name, "Hiriyur")
        self.assertEqual(self.dharmapura.block.district.name, "Chitradurga")
        self.assertFalse(self.dharmapura.is_high_risk)
        self.assertFalse(self.dharmapura.is_demo_data)

    def test_duplicate_state_code_prevention(self):
        """Test database uniqueness constraint on State.code"""
        with self.assertRaises(IntegrityError):
            State.objects.create(name="Karnataka Duplicate", code="KA")

    def test_duplicate_district_within_state_prevention(self):
        """Test uniqueness constraint on (District.name, District.state)"""
        with self.assertRaises(IntegrityError):
            District.objects.create(name="Chitradurga", state=self.karnataka)

    def test_api_state_filtering(self):
        """Test GET /api/v1/locations/states/?code=KA"""
        res = self.client.get('/api/v1/locations/states/?code=KA')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['code'], 'KA')
        self.assertEqual(results[0]['name'], 'Karnataka')

    def test_api_district_cascading_filter(self):
        """Test GET /api/v1/locations/districts/?state_code=KA"""
        res = self.client.get('/api/v1/locations/districts/?state_code=KA')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        district_names = [d['name'] for d in results]
        self.assertIn("Chitradurga", district_names)
        self.assertIn("Raichur", district_names)
        self.assertNotIn("Paschim Medinipur", district_names)

    def test_api_block_cascading_filter(self):
        """Test GET /api/v1/locations/blocks/?district_id=<chitradurga_id>"""
        res = self.client.get(f'/api/v1/locations/blocks/?district_id={self.chitradurga.id}')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        block_names = [b['name'] for b in results]
        self.assertIn("Hiriyur", block_names)
        self.assertNotIn("Manvi", block_names)

    def test_api_village_cascading_filter(self):
        """Test GET /api/v1/locations/villages/?district_id=<chitradurga_id>"""
        res = self.client.get(f'/api/v1/locations/villages/?district_id={self.chitradurga.id}')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        village_names = [v['name'] for v in results]
        self.assertIn("Dharmapura", village_names)
        self.assertNotIn("Kallur", village_names)
        self.assertEqual(results[0]['census_village_code'], "603230")

    def test_demo_data_isolation_filter(self):
        """Test filtering by is_demo_data=false excludes demo reference records"""
        res = self.client.get('/api/v1/locations/districts/?is_demo_data=false')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get('results', res.data)
        district_names = [d['name'] for d in results]
        self.assertIn("Chitradurga", district_names)
        self.assertNotIn("Paschim Medinipur", district_names)
