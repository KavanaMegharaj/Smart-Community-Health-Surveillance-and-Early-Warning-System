from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from data_quality.models import DataQualityAuditLog
from data_quality.serializers import DataQualityAuditLogSerializer
from data_quality.services import DataQualityEngine
from accounts.permissions import IsAdminUserRole


class DataQualitySummaryAPIView(APIView):
    """
    Returns system-wide data completeness, range validation flags, and IoT sensor fleet health.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        summary = DataQualityEngine.get_system_data_quality_summary()
        return Response(summary, status=status.HTTP_200_OK)


class DataQualityAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only viewset for data quality and range violation audit logs.
    """
    queryset = DataQualityAuditLog.objects.all().order_by('-created_at')
    serializer_class = DataQualityAuditLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        entity_type = self.request.query_params.get('entity_type')
        issue_type = self.request.query_params.get('issue_type')
        severity = self.request.query_params.get('severity')
        is_resolved = self.request.query_params.get('is_resolved')

        if entity_type:
            queryset = queryset.filter(entity_type=entity_type)
        if issue_type:
            queryset = queryset.filter(issue_type=issue_type)
        if severity:
            queryset = queryset.filter(severity=severity)
        if is_resolved is not None:
            queryset = queryset.filter(is_resolved=(is_resolved.lower() in ['true', '1']))

        return queryset


class RunAuditAPIView(APIView):
    """
    Trigger a fresh audit across sensor nodes and measurements.
    """
    permission_classes = [IsAdminUserRole]

    def post(self, request):
        audit_result = DataQualityEngine.check_sensor_fleet_health()
        return Response({
            "status": "AUDIT_COMPLETED",
            "result": audit_result
        }, status=status.HTTP_200_OK)
