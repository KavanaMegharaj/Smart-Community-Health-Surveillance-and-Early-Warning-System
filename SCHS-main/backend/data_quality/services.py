from datetime import timedelta
from django.utils import timezone
from data_quality.models import DataQualityAuditLog, EntityType, QualityIssueType, IssueSeverity
from water_quality.models import WaterQualityMeasurement
from sensors_iot.models import SensorNode, SensorNodeStatus, SensorTelemetry
from surveillance.models import HealthCaseReport
from weather.models import WeatherRecord


class DataQualityEngine:
    """
    Data quality and integrity monitor.
    Validates physical plausible ranges, audits missing fields, and tracks sensor freshness.
    """

    # Physical plausible limits for water quality parameters (not arbitrary thresholds, but physical constraints)
    LIMITS = {
        'ph': (0.0, 14.0),
        'turbidity_ntu': (0.0, 2000.0),
        'tds_mg_l': (0.0, 10000.0),
        'temperature_c': (-5.0, 60.0),
        'residual_chlorine_mg_l': (0.0, 15.0),
        'dissolved_oxygen_mg_l': (0.0, 25.0),
    }

    @classmethod
    def validate_water_measurement(cls, measurement: WaterQualityMeasurement) -> list:
        issues = []

        for field, (min_val, max_val) in cls.LIMITS.items():
            val = getattr(measurement, field, None)
            if val is not None:
                val_float = float(val)
                if val_float < min_val or val_float > max_val:
                    log = DataQualityAuditLog.objects.create(
                        entity_type=EntityType.WATER_MEASUREMENT,
                        entity_id=str(measurement.id),
                        issue_type=QualityIssueType.OUT_OF_RANGE_VALUE,
                        severity=IssueSeverity.HIGH,
                        description=f"Physically implausible value for {field}: {val_float} (Valid Range: [{min_val}, {max_val}]).",
                        details={
                            'field': field,
                            'recorded_value': val_float,
                            'valid_range': [min_val, max_val],
                            'water_source_id': str(measurement.water_source_id),
                        }
                    )
                    issues.append(log)

        return issues

    @classmethod
    def check_sensor_fleet_health(cls) -> dict:
        """
        Audits all registered IoT sensor nodes.
        Flags nodes that are marked ONLINE but have not transmitted telemetry in >24 hours.
        """
        now = timezone.now()
        staleness_cutoff = now - timedelta(hours=24)
        
        all_nodes = SensorNode.objects.all()
        total_nodes = all_nodes.count()
        online_nodes = 0
        stale_nodes = []

        for node in all_nodes:
            if node.last_telemetry_at:
                if node.last_telemetry_at >= staleness_cutoff:
                    online_nodes += 1
                else:
                    # Node has gone stale
                    if node.status == SensorNodeStatus.ONLINE:
                        node.status = SensorNodeStatus.OFFLINE
                        node.save(update_fields=['status', 'updated_at'])

                    # Check if an unresolved audit log already exists
                    existing = DataQualityAuditLog.objects.filter(
                        entity_type=EntityType.SENSOR_TELEMETRY,
                        entity_id=node.device_id,
                        issue_type=QualityIssueType.STALE_SENSOR_DATA,
                        is_resolved=False
                    ).first()

                    if not existing:
                        log = DataQualityAuditLog.objects.create(
                            entity_type=EntityType.SENSOR_TELEMETRY,
                            entity_id=node.device_id,
                            issue_type=QualityIssueType.STALE_SENSOR_DATA,
                            severity=IssueSeverity.HIGH,
                            description=f"Sensor node {node.device_id} ({node.name}) has not sent telemetry since {node.last_telemetry_at.strftime('%Y-%m-%d %H:%M')}.",
                            details={
                                'device_id': node.device_id,
                                'last_telemetry_at': node.last_telemetry_at.isoformat(),
                                'water_source': node.water_source.name,
                            }
                        )
                        stale_nodes.append(log)

        uptime_rate = round((online_nodes / total_nodes * 100.0), 1) if total_nodes > 0 else 100.0

        return {
            "total_sensor_nodes": total_nodes,
            "online_sensor_nodes": online_nodes,
            "offline_or_stale_nodes": total_nodes - online_nodes,
            "fleet_uptime_percentage": uptime_rate,
            "new_stale_alerts_created": len(stale_nodes)
        }

    @classmethod
    def get_system_data_quality_summary(cls) -> dict:
        """
        Calculates aggregate completeness, audit metrics, and fleet health.
        """
        total_water_tests = WaterQualityMeasurement.objects.count()
        total_cases = HealthCaseReport.objects.count()
        total_sensor_records = SensorTelemetry.objects.count()
        total_weather_records = WeatherRecord.objects.count()

        total_records = total_water_tests + total_cases + total_sensor_records + total_weather_records

        # Calculate completeness across water measurements
        complete_water_tests = WaterQualityMeasurement.objects.filter(
            ph__isnull=False,
            turbidity_ntu__isnull=False
        ).count()
        completeness_pct = round((complete_water_tests / total_water_tests * 100.0), 1) if total_water_tests > 0 else 100.0

        sensor_health = cls.check_sensor_fleet_health()

        active_issues_count = DataQualityAuditLog.objects.filter(is_resolved=False).count()
        recent_issues = list(
            DataQualityAuditLog.objects.filter(is_resolved=False)[:10]
            .values('id', 'entity_type', 'entity_id', 'issue_type', 'severity', 'description', 'created_at')
        )

        return {
            "total_records_ingested": total_records,
            "dataset_counts": {
                "water_quality_measurements": total_water_tests,
                "health_case_reports": total_cases,
                "iot_sensor_telemetry": total_sensor_records,
                "weather_records": total_weather_records
            },
            "data_completeness_percentage": completeness_pct,
            "sensor_fleet_health": sensor_health,
            "active_quality_issues_count": active_issues_count,
            "recent_audit_issues": recent_issues
        }
