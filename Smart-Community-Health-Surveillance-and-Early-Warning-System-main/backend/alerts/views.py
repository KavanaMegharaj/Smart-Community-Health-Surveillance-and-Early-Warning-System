from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from alerts.models import EarlyWarningAlert, AlertStatus
from alerts.serializers import EarlyWarningAlertSerializer, AlertResolutionActionSerializer
from accounts.permissions import IsHealthOfficer


class EarlyWarningAlertViewSet(viewsets.ModelViewSet):
    queryset = EarlyWarningAlert.objects.all().select_related(
        'village', 'village__block__district', 'water_source', 'acknowledged_by', 'resolved_by'
    )
    serializer_class = EarlyWarningAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        village_id = self.request.query_params.get('village_id')
        district_id = self.request.query_params.get('district_id')
        alert_type = self.request.query_params.get('alert_type')
        severity = self.request.query_params.get('severity')
        status_param = self.request.query_params.get('status')
        active_only = self.request.query_params.get('active_only')

        if village_id:
            queryset = queryset.filter(village_id=village_id)
        if district_id:
            queryset = queryset.filter(village__block__district_id=district_id)
        if alert_type:
            queryset = queryset.filter(alert_type=alert_type)
        if severity:
            queryset = queryset.filter(severity=severity)
        if status_param:
            queryset = queryset.filter(status=status_param)
        if active_only and active_only.lower() in ['true', '1']:
            queryset = queryset.filter(status__in=[AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED, AlertStatus.UNDER_INVESTIGATION])

        return queryset

    @action(detail=True, methods=['post'], permission_classes=[IsHealthOfficer])
    def acknowledge(self, request, pk=None):
        alert = self.get_object()
        if alert.status == AlertStatus.RESOLVED:
            return Response({"error": "Cannot acknowledge an already resolved alert."}, status=status.HTTP_400_BAD_REQUEST)
        
        alert.status = AlertStatus.ACKNOWLEDGED
        alert.acknowledged_by = request.user
        alert.acknowledged_at = timezone.now()
        alert.save(update_fields=['status', 'acknowledged_by', 'acknowledged_at', 'updated_at'])
        
        return Response(EarlyWarningAlertSerializer(alert).data)

    @action(detail=True, methods=['post'], permission_classes=[IsHealthOfficer])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        serializer = AlertResolutionActionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        alert.status = AlertStatus.RESOLVED
        alert.resolution_notes = serializer.validated_data['resolution_notes']
        alert.resolved_by = request.user
        alert.resolved_at = timezone.now()
        alert.save(update_fields=['status', 'resolution_notes', 'resolved_by', 'resolved_at', 'updated_at'])

        return Response(EarlyWarningAlertSerializer(alert).data)
