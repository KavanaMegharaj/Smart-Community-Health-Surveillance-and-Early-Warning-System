from rest_framework import serializers
from weather.models import WeatherRecord


class WeatherRecordSerializer(serializers.ModelSerializer):
    village_name = serializers.CharField(source='village.name', read_only=True)
    district_name = serializers.CharField(source='village.block.district.name', read_only=True)

    class Meta:
        model = WeatherRecord
        fields = [
            'id', 'village', 'village_name', 'district_name',
            'recorded_at', 'data_source',
            'temperature_c', 'relative_humidity_percent',
            'precipitation_mm', 'rain_mm', 'surface_pressure_hpa',
            'soil_temperature_c', 'soil_moisture_m3_m3', 'wind_speed_kmh',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']
