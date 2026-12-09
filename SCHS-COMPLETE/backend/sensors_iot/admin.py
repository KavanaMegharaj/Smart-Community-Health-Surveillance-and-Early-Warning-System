from django.contrib import admin
from sensors_iot.models import SensorNode, SensorTelemetry


@admin.register(SensorNode)
class SensorNodeAdmin(admin.ModelAdmin):
    list_display = ('device_id', 'name', 'water_source', 'status', 'battery_percentage', 'signal_rssi_dbm', 'last_telemetry_at')
    list_filter = ('status', 'hardware_model', 'water_source__village__block__district')
    search_fields = ('device_id', 'name', 'auth_token')


@admin.register(SensorTelemetry)
class SensorTelemetryAdmin(admin.ModelAdmin):
    list_display = ('sensor_node', 'timestamp', 'ph', 'turbidity_ntu', 'temperature_c', 'battery_voltage', 'signal_rssi')
    list_filter = ('sensor_node__status',)
    search_fields = ('sensor_node__device_id',)
