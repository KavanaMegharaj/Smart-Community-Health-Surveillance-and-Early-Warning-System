from rest_framework import serializers
from sensors_iot.models import SensorNode, SensorTelemetry


class SensorNodeSerializer(serializers.ModelSerializer):
    water_source_name = serializers.CharField(source='water_source.name', read_only=True)
    village_name = serializers.CharField(source='water_source.village.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = SensorNode
        fields = [
            'id', 'device_id', 'name', 'water_source', 'water_source_name',
            'village_name', 'hardware_model', 'firmware_version',
            'status', 'status_display', 'battery_percentage',
            'signal_rssi_dbm', 'last_telemetry_at', 'auth_token',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'auth_token', 'created_at', 'updated_at']


class SensorTelemetrySerializer(serializers.ModelSerializer):
    device_id = serializers.CharField(source='sensor_node.device_id', read_only=True)

    class Meta:
        model = SensorTelemetry
        fields = [
            'id', 'sensor_node', 'device_id', 'timestamp',
            'ph', 'turbidity_ntu', 'temperature_c',
            'battery_voltage', 'signal_rssi', 'raw_payload',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class SensorIngestPayloadSerializer(serializers.Serializer):
    """
    Direct ingestion contract for ESP32 hardware telemetry transmission.
    """
    device_id = serializers.CharField(max_length=50)
    timestamp = serializers.DateTimeField(required=False)
    ph = serializers.DecimalField(max_digits=4, decimal_places=2, required=False, allow_null=True)
    turbidity_ntu = serializers.DecimalField(max_digits=6, decimal_places=2, required=False, allow_null=True)
    temperature_c = serializers.DecimalField(max_digits=4, decimal_places=2, required=False, allow_null=True)
    battery_voltage = serializers.DecimalField(max_digits=4, decimal_places=2, required=False, allow_null=True)
    signal_rssi = serializers.IntegerField(required=False, allow_null=True)
    raw_payload = serializers.JSONField(required=False, allow_null=True)
