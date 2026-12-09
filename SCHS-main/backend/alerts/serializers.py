from rest_framework import serializers
from alerts.models import EarlyWarningAlert


class EarlyWarningAlertSerializer(serializers.ModelSerializer):
    village_name = serializers.CharField(source='village.name', read_only=True)
    district_name = serializers.CharField(source='village.block.district.name', read_only=True)
    water_source_name = serializers.CharField(source='water_source.name', read_only=True)
    acknowledged_by_name = serializers.CharField(source='acknowledged_by.username', read_only=True)
    resolved_by_name = serializers.CharField(source='resolved_by.username', read_only=True)
    
    alert_type_display = serializers.CharField(source='get_alert_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = EarlyWarningAlert
        fields = [
            'id', 'alert_type', 'alert_type_display', 'severity', 'severity_display',
            'title', 'description', 'village', 'village_name', 'district_name',
            'water_source', 'water_source_name', 'trigger_data',
            'status', 'status_display',
            'acknowledged_by', 'acknowledged_by_name', 'acknowledged_at',
            'resolution_notes', 'resolved_by', 'resolved_by_name', 'resolved_at',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'created_at', 'updated_at',
            'acknowledged_by', 'acknowledged_at', 'resolved_by', 'resolved_at'
        ]


class AlertResolutionActionSerializer(serializers.Serializer):
    resolution_notes = serializers.CharField(required=True, min_length=5)
