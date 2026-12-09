from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from locations.models import State, District, Block, PrimaryHealthCenter, Village
from water_quality.models import WaterSource
from sensors_iot.models import SensorNode, SensorNodeStatus

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds baseline administrative locations, water sources, IoT sensor nodes, and demo accounts"

    def handle(self, *args, **options):
        self.stdout.write("Seeding baseline surveillance data...")

        # 1. State
        state, _ = State.objects.get_or_create(
            code="WB",
            defaults={"name": "West Bengal"}
        )

        # 2. District
        district, _ = District.objects.get_or_create(
            code="PS",
            state=state,
            defaults={"name": "Paschim Medinipur"}
        )

        # 3. Block
        block, _ = Block.objects.get_or_create(
            code="DB",
            district=district,
            defaults={"name": "Debra"}
        )

        # 4. Primary Health Center
        phc, _ = PrimaryHealthCenter.objects.get_or_create(
            name="Debra Rural Hospital / BPHC",
            block=block,
            facility_type="CHC",
            defaults={
                "latitude": 22.385000,
                "longitude": 87.568000,
                "contact_number": "+91-3222-268000",
                "in_charge_name": "Dr. S. Mukherjee (Block Medical Officer of Health)"
            }
        )

        # 5. Villages
        v1, _ = Village.objects.get_or_create(
            name="Radhamohanpur",
            block=block,
            defaults={
                "latitude": 22.378500,
                "longitude": 87.572100,
                "population": 4250,
                "is_high_risk": True,
                "primary_health_center": phc
            }
        )

        v2, _ = Village.objects.get_or_create(
            name="Gongasole",
            block=block,
            defaults={
                "latitude": 22.392000,
                "longitude": 87.581000,
                "population": 2890,
                "is_high_risk": False,
                "primary_health_center": phc
            }
        )

        v3, _ = Village.objects.get_or_create(
            name="Balichak",
            block=block,
            defaults={
                "latitude": 22.365000,
                "longitude": 87.551000,
                "population": 6120,
                "is_high_risk": True,
                "primary_health_center": phc
            }
        )

        # 6. Water Sources
        ws1, _ = WaterSource.objects.get_or_create(
            source_code="WS-WB-DB-001",
            defaults={
                "name": "Radhamohanpur Primary School Deep Tube Well",
                "source_type": "TUBE_WELL_DEEP",
                "village": v1,
                "latitude": 22.378900,
                "longitude": 87.572500,
                "operational_status": "FUNCTIONAL",
                "is_public_source": True,
                "depth_feet": 180
            }
        )

        ws2, _ = WaterSource.objects.get_or_create(
            source_code="WS-WB-DB-002",
            defaults={
                "name": "Kansabati River Canal Lift Point",
                "source_type": "RIVER_CANAL",
                "village": v1,
                "latitude": 22.381200,
                "longitude": 87.576000,
                "operational_status": "FUNCTIONAL",
                "is_public_source": True
            }
        )

        ws3, _ = WaterSource.objects.get_or_create(
            source_code="WS-WB-DB-003",
            defaults={
                "name": "Balichak Community Pond & Sand Filter",
                "source_type": "POND_LAKE",
                "village": v3,
                "latitude": 22.366200,
                "longitude": 87.553200,
                "operational_status": "MAINTENANCE_REQUIRED",
                "is_public_source": True
            }
        )

        # 7. IoT Sensor Nodes
        SensorNode.objects.get_or_create(
            device_id="ESP32-NODE-001",
            defaults={
                "name": "Radhamohanpur School Well Telemetry Probe",
                "water_source": ws1,
                "hardware_model": "ESP32-WROOM-32U + Gravity pH/Turbidity",
                "firmware_version": "v1.2.0-prod",
                "status": SensorNodeStatus.ONLINE,
                "battery_percentage": 92.5,
                "signal_rssi_dbm": -68
            }
        )

        SensorNode.objects.get_or_create(
            device_id="ESP32-NODE-002",
            defaults={
                "name": "Kansabati Canal Water Station Probe",
                "water_source": ws2,
                "hardware_model": "ESP32-WROOM-32U + Industrial Turbidity RS485",
                "firmware_version": "v1.2.0-prod",
                "status": SensorNodeStatus.ONLINE,
                "battery_percentage": 87.0,
                "signal_rssi_dbm": -74
            }
        )

        # 8. Demo Users
        # Admin
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser(
                username="admin",
                password="HealthSurv@2026",
                email="admin@smarthealth.gov.in",
                first_name="Dr. Arvind",
                last_name="Sharma",
                role="ADMIN",
                employee_id="ADM-HQ-001"
            )

        # Health Officer
        if not User.objects.filter(username="health_officer").exists():
            User.objects.create_user(
                username="health_officer",
                password="HealthSurv@2026",
                email="officer@smarthealth.gov.in",
                first_name="Dr. Sneha",
                last_name="Roy",
                role="HEALTH_OFFICER",
                employee_id="BMOH-WB-014",
                assigned_phc=phc
            )

        # ASHA Worker
        if not User.objects.filter(username="asha_worker").exists():
            User.objects.create_user(
                username="asha_worker",
                password="HealthSurv@2026",
                email="asha@smarthealth.gov.in",
                first_name="Priya",
                last_name="Mondal",
                role="ASHA_WORKER",
                employee_id="ASHA-WB-042",
                assigned_village=v1
            )

        self.stdout.write(self.style.SUCCESS("Successfully seeded baseline surveillance data."))
