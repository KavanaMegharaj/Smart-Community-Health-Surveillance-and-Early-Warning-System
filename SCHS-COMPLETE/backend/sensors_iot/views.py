from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from sensors_iot.models import SensorNode, SensorTelemetry, SensorNodeStatus
from sensors_iot.serializers import (
    SensorNodeSerializer,
    SensorTelemetrySerializer,
    SensorIngestPayloadSerializer
)
from water_quality.models import WaterQualityMeasurement, TestMethod
from common.models import DataSource
from alerts.services import evaluate_water_measurement_alert


class SensorNodeViewSet(viewsets.ModelViewSet):
    queryset = SensorNode.objects.all().select_related('water_source', 'water_source__village')
    serializer_class = SensorNodeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        village_id = self.request.query_params.get('village_id')
        status_param = self.request.query_params.get('status')
        if village_id:
            queryset = queryset.filter(water_source__village_id=village_id)
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset


class SensorTelemetryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SensorTelemetry.objects.all().select_related('sensor_node', 'sensor_node__water_source')
    serializer_class = SensorTelemetrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        device_id = self.request.query_params.get('device_id')
        sensor_node_id = self.request.query_params.get('sensor_node_id')
        if device_id:
            queryset = queryset.filter(sensor_node__device_id=device_id)
        if sensor_node_id:
            queryset = queryset.filter(sensor_node_id=sensor_node_id)
        return queryset


class SensorIngestAPIView(APIView):
    """
    High-throughput hardware ingestion endpoint for ESP32 IoT Nodes.
    Authenticates nodes via 'X-Sensor-Token' header and persists real readings.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.headers.get('X-Sensor-Token')
        serializer = SensorIngestPayloadSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        device_id = serializer.validated_data['device_id']
        
        # Verify node registration and auth token
        try:
            node = SensorNode.objects.get(device_id=device_id)
        except SensorNode.DoesNotExist:
            return Response(
                {"error": f"Sensor device '{device_id}' is not registered in surveillance network."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not token or not node.verify_token(token):
            return Response({"error": "Invalid or missing X-Sensor-Token header."}, status=status.HTTP_401_UNAUTHORIZED)

        now = serializer.validated_data.get('timestamp') or timezone.now()
        ph = serializer.validated_data.get('ph')
        turbidity = serializer.validated_data.get('turbidity_ntu')
        temperature = serializer.validated_data.get('temperature_c')
        battery = serializer.validated_data.get('battery_voltage')
        rssi = serializer.validated_data.get('signal_rssi')

        # Persist time-series telemetry
        telemetry = SensorTelemetry.objects.create(
            sensor_node=node,
            timestamp=now,
            ph=ph,
            turbidity_ntu=turbidity,
            temperature_c=temperature,
            battery_voltage=battery,
            signal_rssi=rssi,
            raw_payload=serializer.validated_data.get('raw_payload') or request.data
        )

        # Update node status & heartbeat
        node.last_telemetry_at = now
        node.status = SensorNodeStatus.ONLINE
        if battery:
            # Approximate battery % from 3.3V-4.2V Li-ion range if applicable
            try:
                v = float(battery)
                node.battery_percentage = max(0, min(100, int(((v - 3.3) / 0.9) * 100)))
            except (ValueError, TypeError):
                pass
        if rssi:
            node.signal_rssi_dbm = rssi
        node.save(update_fields=['last_telemetry_at', 'status', 'battery_percentage', 'signal_rssi_dbm', 'updated_at'])

        # Mirror sensor measurement to water quality log for unified surveillance
        if ph is not None or turbidity is not None or temperature is not None:
            wq_measurement = WaterQualityMeasurement.objects.create(
                water_source=node.water_source,
                sample_timestamp=now,
                data_source=DataSource.IOT_SENSOR,
                test_method=TestMethod.IOT_SENSOR_PROBE,
                ph=ph,
                turbidity_ntu=turbidity,
                temperature_c=temperature,
                notes=f"Ingested from IoT Sensor Node {node.device_id}"
            )
            evaluate_water_measurement_alert(wq_measurement)

        return Response({
            "status": "INGESTED_SUCCESSFULLY",
            "telemetry_id": str(telemetry.id),
            "device_id": node.device_id,
            "timestamp": now.isoformat()
        }, status=status.HTTP_201_CREATED)
