import uuid
from django.db import models


class DataSource(models.TextChoices):
    """
    Standardized data sources metadata for all surveillance,
    environmental, water quality, geographic reference, and sensor readings.
    """
    OPEN_METEO = 'OPEN_METEO', 'Open-Meteo Weather API'
    ASHA = 'ASHA', 'ASHA Community Health Worker'
    CPCB = 'CPCB', 'Central Pollution Control Board'
    JJM = 'JJM', 'Jal Jeevan Mission'
    IDSP = 'IDSP', 'Integrated Disease Surveillance Programme'
    IOT_SENSOR = 'IOT_SENSOR', 'IoT / ESP32 Sensor Telemetry'
    LABORATORY = 'LABORATORY', 'Accredited Water Testing Laboratory'
    CITIZEN = 'CITIZEN', 'Community / Citizen Surveillance'
    GOVT_OPEN_DATA = 'GOVT_OPEN_DATA', 'Government Open Data Portal (Data.gov.in)'
    LG_DIRECTORY = 'LG_DIRECTORY', 'Local Government Directory (LGD / MoPR)'
    CENSUS = 'CENSUS', 'Census of India Administrative Directory'
    HEALTH_FACILITY_REGISTRY = 'HEALTH_FACILITY_REGISTRY', 'National Health Facility Registry (NHM / ABDM)'


class BaseModel(models.Model):
    """
    Abstract base model providing UUID primary key and timestamp tracking.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
