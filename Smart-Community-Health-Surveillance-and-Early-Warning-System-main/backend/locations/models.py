from django.db import models
from common.models import BaseModel, DataSource


class State(BaseModel):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=10, unique=True, help_text="Standard state code (e.g. KA, WB, MH, UP, OD)")
    data_source = models.CharField(max_length=50, choices=DataSource.choices, default=DataSource.LG_DIRECTORY)
    source_reference = models.CharField(max_length=255, blank=True, null=True, help_text="Source URL or registry identifier")
    provenance_metadata = models.JSONField(default=dict, blank=True, help_text="Structured provenance metadata")
    is_demo_data = models.BooleanField(default=False, help_text="Flag for development/demo isolation")

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class District(BaseModel):
    name = models.CharField(max_length=100)
    state = models.ForeignKey(State, on_delete=models.CASCADE, related_name='districts')
    code = models.CharField(max_length=20, blank=True, null=True, help_text="Official district census / LGD code")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, help_text="District HQ latitude")
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, help_text="District HQ longitude")
    data_source = models.CharField(max_length=50, choices=DataSource.choices, default=DataSource.LG_DIRECTORY)
    source_reference = models.CharField(max_length=255, blank=True, null=True)
    provenance_metadata = models.JSONField(default=dict, blank=True)
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        unique_together = ('name', 'state')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.state.name})"


class Block(BaseModel):
    """
    Administrative Sub-district / Tehsil / Taluk / Block unit.
    """
    name = models.CharField(max_length=100)
    district = models.ForeignKey(District, on_delete=models.CASCADE, related_name='blocks')
    code = models.CharField(max_length=20, blank=True, null=True, help_text="Official Taluk / Sub-District LGD code")
    data_source = models.CharField(max_length=50, choices=DataSource.choices, default=DataSource.LG_DIRECTORY)
    source_reference = models.CharField(max_length=255, blank=True, null=True)
    provenance_metadata = models.JSONField(default=dict, blank=True)
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        unique_together = ('name', 'district')
        ordering = ['name']

    def __str__(self):
        return f"{self.name}, {self.district.name}"


class FacilityType(models.TextChoices):
    PHC = 'PHC', 'Primary Health Centre'
    CHC = 'CHC', 'Community Health Centre'
    SUB_CENTER = 'SUB_CENTER', 'Health Sub-Centre'
    TALUK_HOSPITAL = 'TALUK_HOSPITAL', 'Taluk / Sub-Divisional Hospital'
    DISTRICT_HOSPITAL = 'DISTRICT_HOSPITAL', 'District Hospital'


class PrimaryHealthCenter(BaseModel):
    name = models.CharField(max_length=150)
    facility_type = models.CharField(max_length=30, choices=FacilityType.choices, default=FacilityType.PHC)
    block = models.ForeignKey(Block, on_delete=models.CASCADE, related_name='health_centers')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    contact_number = models.CharField(max_length=20, blank=True, null=True)
    in_charge_name = models.CharField(max_length=120, blank=True, null=True)
    data_source = models.CharField(max_length=50, choices=DataSource.choices, default=DataSource.HEALTH_FACILITY_REGISTRY)
    source_reference = models.CharField(max_length=255, blank=True, null=True)
    provenance_metadata = models.JSONField(default=dict, blank=True)
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.get_facility_type_display()}) - {self.block.name}"


class Village(BaseModel):
    name = models.CharField(max_length=120)
    block = models.ForeignKey(Block, on_delete=models.CASCADE, related_name='villages')
    primary_health_center = models.ForeignKey(
        PrimaryHealthCenter,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_villages'
    )
    census_village_code = models.CharField(max_length=30, blank=True, null=True, unique=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    population = models.PositiveIntegerField(default=0)
    is_high_risk = models.BooleanField(default=False, help_text="Flagged for recurring water-borne outbreaks")
    boundary_geojson = models.JSONField(null=True, blank=True, help_text="GeoJSON Polygon / MultiPolygon geometry")
    data_source = models.CharField(max_length=50, choices=DataSource.choices, default=DataSource.CENSUS)
    source_reference = models.CharField(max_length=255, blank=True, null=True)
    provenance_metadata = models.JSONField(default=dict, blank=True)
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name}, {self.block.name} ({self.block.district.name})"
