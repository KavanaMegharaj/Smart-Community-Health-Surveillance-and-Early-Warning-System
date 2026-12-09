from rest_framework import serializers
from locations.models import State, District, Block, PrimaryHealthCenter, Village


class StateSerializer(serializers.ModelSerializer):
    districts_count = serializers.IntegerField(source='districts.count', read_only=True)

    class Meta:
        model = State
        fields = [
            'id', 'name', 'code', 'districts_count',
            'data_source', 'source_reference', 'provenance_metadata', 'is_demo_data',
            'created_at'
        ]


class DistrictSerializer(serializers.ModelSerializer):
    state_name = serializers.CharField(source='state.name', read_only=True)
    blocks_count = serializers.IntegerField(source='blocks.count', read_only=True)

    class Meta:
        model = District
        fields = [
            'id', 'name', 'code', 'state', 'state_name', 'blocks_count',
            'latitude', 'longitude',
            'data_source', 'source_reference', 'provenance_metadata', 'is_demo_data',
            'created_at'
        ]


class BlockSerializer(serializers.ModelSerializer):
    district_name = serializers.CharField(source='district.name', read_only=True)
    state_id = serializers.UUIDField(source='district.state.id', read_only=True)
    state_name = serializers.CharField(source='district.state.name', read_only=True)
    villages_count = serializers.IntegerField(source='villages.count', read_only=True)

    class Meta:
        model = Block
        fields = [
            'id', 'name', 'code', 'district', 'district_name', 'state_id', 'state_name',
            'villages_count',
            'data_source', 'source_reference', 'provenance_metadata', 'is_demo_data',
            'created_at'
        ]


class PrimaryHealthCenterSerializer(serializers.ModelSerializer):
    block_name = serializers.CharField(source='block.name', read_only=True)
    district_id = serializers.UUIDField(source='block.district.id', read_only=True)
    district_name = serializers.CharField(source='block.district.name', read_only=True)
    facility_type_display = serializers.CharField(source='get_facility_type_display', read_only=True)

    class Meta:
        model = PrimaryHealthCenter
        fields = [
            'id', 'name', 'facility_type', 'facility_type_display',
            'block', 'block_name', 'district_id', 'district_name',
            'latitude', 'longitude', 'contact_number', 'in_charge_name',
            'data_source', 'source_reference', 'provenance_metadata', 'is_demo_data',
            'created_at'
        ]


class VillageSerializer(serializers.ModelSerializer):
    block_name = serializers.CharField(source='block.name', read_only=True)
    district_id = serializers.UUIDField(source='block.district.id', read_only=True)
    district_name = serializers.CharField(source='block.district.name', read_only=True)
    state_id = serializers.UUIDField(source='block.district.state.id', read_only=True)
    state_name = serializers.CharField(source='block.district.state.name', read_only=True)
    phc_name = serializers.CharField(source='primary_health_center.name', read_only=True)

    class Meta:
        model = Village
        fields = [
            'id', 'name', 'census_village_code', 'block', 'block_name',
            'district_id', 'district_name', 'state_id', 'state_name',
            'primary_health_center', 'phc_name',
            'latitude', 'longitude', 'population', 'is_high_risk',
            'boundary_geojson',
            'data_source', 'source_reference', 'provenance_metadata', 'is_demo_data',
            'created_at'
        ]
