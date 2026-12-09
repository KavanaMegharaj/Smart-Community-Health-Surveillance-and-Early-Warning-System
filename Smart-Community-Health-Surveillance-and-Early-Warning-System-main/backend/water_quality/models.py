from django.db import models
from django.conf import settings
from common.models import BaseModel, DataSource
from locations.models import Village


class WaterSourceType(models.TextChoices):
    HANDPUMP = 'HANDPUMP', 'Handpump (India Mark II / III)'
    BOREWELL = 'BOREWELL', 'Borewell / Tube Well'
    STANDPOST_TAP = 'STANDPOST_TAP', 'Piped Water Supply / Standpost Tap (JJM)'
    OPEN_WELL = 'OPEN_WELL', 'Dug Well / Open Well'
    RIVER_CANAL = 'RIVER_CANAL', 'River / Canal / Stream'
    POND_LAKE = 'POND_LAKE', 'Pond / Lake / Reservoir'
    TANKER = 'TANKER', 'Water Tanker Supply'
    OTHER = 'OTHER', 'Other Water Source'


class OperationalStatus(models.TextChoices):
    FUNCTIONAL = 'FUNCTIONAL', 'Functional'
    NON_FUNCTIONAL = 'NON_FUNCTIONAL', 'Non-Functional / Defunct'
    MAINTENANCE_REQUIRED = 'MAINTENANCE_REQUIRED', 'Maintenance Required'
    CONTAMINATED = 'CONTAMINATED', 'Flagged as Contaminated'


class TestMethod(models.TextChoices):
    FIELD_TEST_KIT = 'FIELD_TEST_KIT', 'Field Test Kit (FTK / Chemical Strips / H2S Vial)'
    LABORATORY_ANALYSIS = 'LABORATORY_ANALYSIS', 'NABL / District Water Testing Lab'
    IOT_SENSOR_PROBE = 'IOT_SENSOR_PROBE', 'Automated IoT Sensor Probe'


class WaterSource(BaseModel):
    name = models.CharField(max_length=150, help_text="Local name or identifier (e.g. Village Market Handpump #2)")
    source_code = models.CharField(max_length=50, blank=True, null=True, unique=True, help_text="Official asset ID / JJM Scheme ID")
    source_type = models.CharField(max_length=30, choices=WaterSourceType.choices, default=WaterSourceType.HANDPUMP)
    village = models.ForeignKey(Village, on_delete=models.CASCADE, related_name='water_sources')
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    operational_status = models.CharField(
        max_length=30,
        choices=OperationalStatus.choices,
        default=OperationalStatus.FUNCTIONAL
    )
    data_source = models.CharField(
        max_length=30,
        choices=DataSource.choices,
        default=DataSource.ASHA,
        help_text="Origin of this water source asset entry"
    )
    is_public_source = models.BooleanField(default=True)
    depth_feet = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    installation_year = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.get_source_type_display()}) - {self.village.name}"


class WaterQualityMeasurement(BaseModel):
    """
    Stores raw physicochemical and microbiological water testing measurements.
    Strictly preserves measured values without arbitrary calculated weights.
    """
    water_source = models.ForeignKey(WaterSource, on_delete=models.CASCADE, related_name='measurements')
    sample_timestamp = models.DateTimeField(help_text="Date and time when sample was collected/tested")
    data_source = models.CharField(
        max_length=30,
        choices=DataSource.choices,
        default=DataSource.ASHA,
        help_text="Standardized source of this measurement data"
    )
    tested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='water_tests_conducted'
    )
    test_method = models.CharField(
        max_length=30,
        choices=TestMethod.choices,
        default=TestMethod.FIELD_TEST_KIT
    )

    # Raw Physicochemical Measurements
    ph = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True, help_text="pH value (0-14)")
    turbidity_ntu = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Turbidity in NTU")
    tds_mg_l = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True, help_text="Total Dissolved Solids (mg/L)")
    temperature_c = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True, help_text="Water temperature (°C)")
    residual_chlorine_mg_l = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="Free Residual Chlorine (mg/L)")
    dissolved_oxygen_mg_l = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="Dissolved Oxygen (mg/L)")
    conductivity_us_cm = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True, help_text="Electrical Conductivity (µS/cm)")

    # Raw Biological / Bacteriological Indicators
    coliform_present = models.BooleanField(null=True, blank=True, help_text="Coliform bacteria presence test result")
    e_coli_cfu_100ml = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True, help_text="E. Coli count (CFU/100 mL)")
    h2s_vial_positive = models.BooleanField(null=True, blank=True, help_text="H2S strip/vial bacteriological test (Black = Positive)")

    notes = models.TextField(blank=True, null=True, help_text="Field observations (e.g. foul smell, rust color, overflow)")

    class Meta:
        ordering = ['-sample_timestamp']

    def __str__(self):
        return f"Water Test for {self.water_source.name} @ {self.sample_timestamp.strftime('%Y-%m-%d %H:%M')}"
