from rest_framework import serializers
from water_quality.models import WaterSource, WaterQualityMeasurement
from locations.models import Village


class WaterSourceSerializer(serializers.ModelSerializer):
    village_name = serializers.CharField(source='village.name', read_only=True)
    district_name = serializers.CharField(source='village.block.district.name', read_only=True)
    source_type_display = serializers.CharField(source='get_source_type_display', read_only=True)
    operational_status_display = serializers.CharField(source='get_operational_status_display', read_only=True)

    class Meta:
        model = WaterSource
        fields = [
            'id', 'name', 'source_code', 'source_type', 'source_type_display',
            'village', 'village_name', 'district_name',
            'latitude', 'longitude', 'operational_status', 'operational_status_display',
            'data_source', 'is_public_source', 'depth_feet', 'installation_year',
            'created_at', 'updated_at'
        ]


class WaterQualityMeasurementSerializer(serializers.ModelSerializer):
    water_source_name = serializers.CharField(source='water_source.name', read_only=True)
    village_name = serializers.CharField(source='water_source.village.name', read_only=True)
    village_id = serializers.UUIDField(source='water_source.village.id', read_only=True)
    tested_by_name = serializers.CharField(source='tested_by.username', read_only=True)
    test_method_display = serializers.CharField(source='get_test_method_display', read_only=True)
    data_source_display = serializers.CharField(source='get_data_source_display', read_only=True)

    class Meta:
        model = WaterQualityMeasurement
        fields = [
            'id', 'water_source', 'water_source_name', 'village_id', 'village_name',
            'sample_timestamp', 'data_source', 'data_source_display',
            'tested_by', 'tested_by_name', 'test_method', 'test_method_display',
            'ph', 'turbidity_ntu', 'tds_mg_l', 'temperature_c',
            'residual_chlorine_mg_l', 'dissolved_oxygen_mg_l', 'conductivity_us_cm',
            'coliform_present', 'e_coli_cfu_100ml', 'h2s_vial_positive',
            'notes', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
