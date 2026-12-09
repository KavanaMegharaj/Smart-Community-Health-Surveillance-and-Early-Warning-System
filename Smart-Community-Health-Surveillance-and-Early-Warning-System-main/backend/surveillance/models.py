from django.db import models
from django.conf import settings
from common.models import BaseModel, DataSource
from locations.models import Village
from water_quality.models import WaterSource


class AgeGroup(models.TextChoices):
    AGE_0_4 = '0_4', '0–4 years (Infant / Under-5)'
    AGE_5_14 = '5_14', '5–14 years (Child / Adolescent)'
    AGE_15_49 = '15_49', '15–49 years (Adult)'
    AGE_50_PLUS = '50_PLUS', '50+ years (Elderly)'


class Gender(models.TextChoices):
    MALE = 'MALE', 'Male'
    FEMALE = 'FEMALE', 'Female'
    OTHER = 'OTHER', 'Other'


class DehydrationLevel(models.TextChoices):
    NONE = 'NONE', 'No Dehydration'
    MILD = 'MILD', 'Mild Dehydration'
    MODERATE = 'MODERATE', 'Moderate Dehydration'
    SEVERE = 'SEVERE', 'Severe Dehydration (Immediate Referral)'


class CaseSeverity(models.TextChoices):
    MILD = 'MILD', 'Mild'
    MODERATE = 'MODERATE', 'Moderate'
    SEVERE = 'SEVERE', 'Severe'
    CRITICAL = 'CRITICAL', 'Critical / Emergency'


class CaseStatus(models.TextChoices):
    SUSPECTED = 'SUSPECTED', 'Suspected Syndromic Case'
    CONFIRMED = 'CONFIRMED', 'Lab-Confirmed Case'
    RECOVERED = 'RECOVERED', 'Recovered'
    HOSPITALIZED = 'HOSPITALIZED', 'Admitted to Hospital / PHC'
    DECEASED = 'DECEASED', 'Deceased'


class HealthCaseReport(BaseModel):
    """
    Privacy-conscious syndromic health case report.
    Excludes patient PII (no names, no Aadhaar, no phone numbers).
    Tracks age brackets, syndromic presentations, and suspected water linkage.
    """
    age_group = models.CharField(max_length=20, choices=AgeGroup.choices)
    gender = models.CharField(max_length=15, choices=Gender.choices)
    village = models.ForeignKey(Village, on_delete=models.CASCADE, related_name='health_cases')
    
    # Syndromic Surveillance Presentation Flags
    acute_diarrhea = models.BooleanField(default=False, help_text="Acute watery diarrhea (>3 loose stools/day)")
    watery_diarrhea_cholera_suspect = models.BooleanField(default=False, help_text="Sudden profuse rice-water diarrhea")
    typhoid_fever = models.BooleanField(default=False, help_text="Step-ladder prolonged high fever with malaise")
    jaundice_hepatitis = models.BooleanField(default=False, help_text="Yellow sclera/skin, dark urine (Viral Hepatitis A/E)")
    dysentery = models.BooleanField(default=False, help_text="Blood and mucus in stools with abdominal cramping")
    severe_vomiting = models.BooleanField(default=False, help_text="Intractable vomiting preventing fluid intake")
    
    dehydration_level = models.CharField(
        max_length=20,
        choices=DehydrationLevel.choices,
        default=DehydrationLevel.NONE
    )
    
    # Water Source Linkage
    suspected_water_source = models.ForeignKey(
        WaterSource,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='linked_health_cases',
        help_text="Water point primarily consumed by the patient/household"
    )
    
    onset_date = models.DateField(help_text="Date when symptoms first appeared")
    severity = models.CharField(max_length=20, choices=CaseSeverity.choices, default=CaseSeverity.MODERATE)
    case_status = models.CharField(max_length=20, choices=CaseStatus.choices, default=CaseStatus.SUSPECTED)
    
    # Metadata & Reporter Linkage
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reported_cases'
    )
    data_source = models.CharField(
        max_length=30,
        choices=DataSource.choices,
        default=DataSource.ASHA,
        help_text="Origin of this surveillance report"
    )
    
    # Optional GPS capture (for field mobile tagging)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    
    treatment_notes = models.TextField(blank=True, null=True, help_text="Field action: ORS/Zinc provided, referral details")

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Case [{self.get_age_group_display()}, {self.gender}] - {self.village.name} ({self.created_at.strftime('%Y-%m-%d')})"
