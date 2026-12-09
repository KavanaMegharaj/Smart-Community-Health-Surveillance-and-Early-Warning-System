from datetime import timedelta
from django.utils import timezone
from alerts.models import EarlyWarningAlert, AlertType, AlertSeverity, AlertStatus


def evaluate_water_measurement_alert(measurement):
    """
    Evaluates raw water test readings against safe drinking water guidelines.
    Generates actionable early warnings for contamination.
    """
    alerts_created = []
    
    # Check 1: Microbiological / Bacteriological Contamination
    if measurement.coliform_present is True or measurement.h2s_vial_positive is True or (measurement.e_coli_cfu_100ml and measurement.e_coli_cfu_100ml > 0):
        alert = EarlyWarningAlert.objects.create(
            alert_type=AlertType.WATER_CONTAMINATION_EXCEEDANCE,
            severity=AlertSeverity.CRITICAL,
            title=f"Microbiological Contamination at {measurement.water_source.name}",
            description=(
                f"Bacteriological contamination detected via {measurement.get_test_method_display()}. "
                f"Positive indicators for Coliform / H2S / E. Coli. Immediate chlorination or alternative source advisory needed."
            ),
            village=measurement.water_source.village,
            water_source=measurement.water_source,
            trigger_data={
                'test_id': str(measurement.id),
                'coliform_present': measurement.coliform_present,
                'h2s_vial_positive': measurement.h2s_vial_positive,
                'e_coli_cfu_100ml': float(measurement.e_coli_cfu_100ml) if measurement.e_coli_cfu_100ml else None,
                'data_source': measurement.data_source,
            },
            status=AlertStatus.ACTIVE
        )
        alerts_created.append(alert)

    # Check 2: High Turbidity Exceedance (NTU > 10 is high, > 25 is severe)
    if measurement.turbidity_ntu and measurement.turbidity_ntu > 10.0:
        severity = AlertSeverity.HIGH if measurement.turbidity_ntu < 25.0 else AlertSeverity.CRITICAL
        alert = EarlyWarningAlert.objects.create(
            alert_type=AlertType.WATER_CONTAMINATION_EXCEEDANCE,
            severity=severity,
            title=f"High Turbidity ({measurement.turbidity_ntu} NTU) at {measurement.water_source.name}",
            description=f"Measured turbidity of {measurement.turbidity_ntu} NTU indicates potential runoff contamination or sediment infiltration.",
            village=measurement.water_source.village,
            water_source=measurement.water_source,
            trigger_data={
                'test_id': str(measurement.id),
                'turbidity_ntu': float(measurement.turbidity_ntu),
            },
            status=AlertStatus.ACTIVE
        )
        alerts_created.append(alert)

    return alerts_created


def evaluate_health_case_cluster_alert(case_report):
    """
    Evaluates whether a newly reported case is part of a rapid localized outbreak cluster.
    """
    alerts_created = []
    village = case_report.village
    now = timezone.now()
    cutoff_72h = now - timedelta(hours=72)
    
    # Count recent cases in the same village in the last 72 hours
    from surveillance.models import HealthCaseReport
    recent_cases = HealthCaseReport.objects.filter(
        village=village,
        created_at__gte=cutoff_72h
    )
    total_count = recent_cases.count()
    cholera_suspects = recent_cases.filter(watery_diarrhea_cholera_suspect=True).count()
    severe_count = recent_cases.filter(severity__in=['SEVERE', 'CRITICAL']).count()
    
    # Outbreak Trigger 1: >= 2 Cholera-suspect cases in 72 hours
    if cholera_suspects >= 2:
        # Check if an active alert already exists for this village and cluster type in last 24h
        existing = EarlyWarningAlert.objects.filter(
            village=village,
            alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER,
            status__in=[AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED],
            created_at__gte=now - timedelta(hours=24)
        ).first()
        
        if not existing:
            alert = EarlyWarningAlert.objects.create(
                alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER,
                severity=AlertSeverity.CRITICAL,
                title=f"Suspected Cholera Cluster ({cholera_suspects} cases) in {village.name}",
                description=(
                    f"Rapid clustering of {cholera_suspects} suspected cholera / acute watery diarrhea cases "
                    f"detected in {village.name} within 72 hours. Immediate epidemiological investigation recommended."
                ),
                village=village,
                water_source=case_report.suspected_water_source,
                trigger_data={
                    'recent_total_cases': total_count,
                    'cholera_suspect_count': cholera_suspects,
                    'severe_case_count': severe_count,
                    'window_hours': 72
                },
                status=AlertStatus.ACTIVE
            )
            alerts_created.append(alert)

    # Outbreak Trigger 2: >= 4 acute diarrheal/dysentery cases in 72 hours in single village
    elif total_count >= 4:
        existing = EarlyWarningAlert.objects.filter(
            village=village,
            alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER,
            status__in=[AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED],
            created_at__gte=now - timedelta(hours=24)
        ).first()
        
        if not existing:
            alert = EarlyWarningAlert.objects.create(
                alert_type=AlertType.DISEASE_OUTBREAK_CLUSTER,
                severity=AlertSeverity.HIGH,
                title=f"Syndromic Case Surge ({total_count} cases) in {village.name}",
                description=f"Syndromic surveillance reports {total_count} water-borne illness cases within the last 72 hours in {village.name}.",
                village=village,
                water_source=case_report.suspected_water_source,
                trigger_data={
                    'recent_total_cases': total_count,
                    'severe_case_count': severe_count,
                    'window_hours': 72
                },
                status=AlertStatus.ACTIVE
            )
            alerts_created.append(alert)

    return alerts_created
