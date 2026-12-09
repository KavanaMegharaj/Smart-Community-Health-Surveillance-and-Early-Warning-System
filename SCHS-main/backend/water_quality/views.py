from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from water_quality.models import WaterSource, WaterQualityMeasurement
from water_quality.serializers import WaterSourceSerializer, WaterQualityMeasurementSerializer
from alerts.services import evaluate_water_measurement_alert
from accounts.permissions import IsASHAWorker, IsRoleOrReadOnly


class WaterSourceViewSet(viewsets.ModelViewSet):
    queryset = WaterSource.objects.all().select_related('village', 'village__block__district')
    serializer_class = WaterSourceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        village_id = self.request.query_params.get('village_id')
        source_type = self.request.query_params.get('source_type')
        status_param = self.request.query_params.get('status')
        if village_id:
            queryset = queryset.filter(village_id=village_id)
        if source_type:
            queryset = queryset.filter(source_type=source_type)
        if status_param:
            queryset = queryset.filter(operational_status=status_param)
        return queryset


class WaterQualityMeasurementViewSet(viewsets.ModelViewSet):
    queryset = WaterQualityMeasurement.objects.all().select_related(
        'water_source', 'water_source__village', 'tested_by'
    )
    serializer_class = WaterQualityMeasurementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        water_source_id = self.request.query_params.get('water_source_id')
        village_id = self.request.query_params.get('village_id')
        data_source = self.request.query_params.get('data_source')
        if water_source_id:
            queryset = queryset.filter(water_source_id=water_source_id)
        if village_id:
            queryset = queryset.filter(water_source__village_id=village_id)
        if data_source:
            queryset = queryset.filter(data_source=data_source)
        return queryset

    def perform_create(self, serializer):
        measurement = serializer.save(
            tested_by=self.request.user if self.request.user.is_authenticated else None
        )
        # Trigger real-time rule evaluation for early warnings
        evaluate_water_measurement_alert(measurement)
