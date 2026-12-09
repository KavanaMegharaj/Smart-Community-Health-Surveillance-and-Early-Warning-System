from django.db import models
from common.models import BaseModel


class EntityType(models.TextChoices):
    WATER_MEASUREMENT = 'WATER_MEASUREMENT', 'Water Quality Measurement'
    SENSOR_TELEMETRY = 'SENSOR_TELEMETRY', 'IoT Sensor Telemetry'
    HEALTH_CASE = 'HEALTH_CASE', 'Health Surveillance Case'
    WEATHER_RECORD = 'WEATHER_RECORD', 'Weather Meteorological Record'


class QualityIssueType(models.TextChoices):
    OUT_OF_RANGE_VALUE = 'OUT_OF_RANGE_VALUE', 'Physically Implausible / Out-of-Range Parameter'
    MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD', 'Missing Critical Field'
    STALE_SENSOR_DATA = 'STALE_SENSOR_DATA', 'Sensor Heartbeat Dropout / Stale Readings (>24h)'
    RAPID_SPIKE_ANOMALY = 'RAPID_SPIKE_ANOMALY', 'Erratic Sensor Jump / Drift'


class IssueSeverity(models.TextChoices):
    LOW = 'LOW', 'Low / Notice'
    MEDIUM = 'MEDIUM', 'Medium / Review Needed'
    HIGH = 'HIGH', 'High / Data Quality Warning'
    CRITICAL = 'CRITICAL', 'Critical / Data Corruption Risk'


class DataQualityAuditLog(BaseModel):
    """
    Audit log tracking data completeness, physical range limits, and sensor reliability.
    """
    entity_type = models.CharField(max_length=40, choices=EntityType.choices)
    entity_id = models.CharField(max_length=64, help_text="ID of the flagged record or device")
    issue_type = models.CharField(max_length=40, choices=QualityIssueType.choices)
    severity = models.CharField(max_length=20, choices=IssueSeverity.choices, default=IssueSeverity.MEDIUM)
    description = models.TextField()
    details = models.JSONField(null=True, blank=True, help_text="Diagnostic values that triggered the quality flag")
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.get_severity_display()}] {self.get_issue_type_display()} - {self.entity_type} ({self.entity_id})"
