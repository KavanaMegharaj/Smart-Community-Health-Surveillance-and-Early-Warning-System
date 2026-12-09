from rest_framework import serializers
from data_quality.models import DataQualityAuditLog


class DataQualityAuditLogSerializer(serializers.ModelSerializer):
    entity_type_display = serializers.CharField(source='get_entity_type_display', read_only=True)
    issue_type_display = serializers.CharField(source='get_issue_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)

    class Meta:
        model = DataQualityAuditLog
        fields = [
            'id', 'entity_type', 'entity_type_display',
            'entity_id', 'issue_type', 'issue_type_display',
            'severity', 'severity_display',
            'description', 'details',
            'is_resolved', 'created_at', 'resolved_at'
        ]
        read_only_fields = ['id', 'created_at']
