from rest_framework import serializers
from surveillance.models import HealthCaseReport


class HealthCaseReportSerializer(serializers.ModelSerializer):
    village_name = serializers.CharField(source='village.name', read_only=True)
    block_id = serializers.UUIDField(source='village.block.id', read_only=True)
    block_name = serializers.CharField(source='village.block.name', read_only=True)
    district_id = serializers.UUIDField(source='village.block.district.id', read_only=True)
    district_name = serializers.CharField(source='village.block.district.name', read_only=True)
    state_id = serializers.UUIDField(source='village.block.district.state.id', read_only=True)
    state_name = serializers.CharField(source='village.block.district.state.name', read_only=True)
    state_code = serializers.CharField(source='village.block.district.state.code', read_only=True)
    
    suspected_water_source_name = serializers.CharField(source='suspected_water_source.name', read_only=True)
    reported_by_name = serializers.CharField(source='reported_by.username', read_only=True)
    reported_by_role = serializers.CharField(source='reported_by.role', read_only=True)
    
    age_group_display = serializers.CharField(source='get_age_group_display', read_only=True)
    gender_display = serializers.CharField(source='get_gender_display', read_only=True)
    dehydration_level_display = serializers.CharField(source='get_dehydration_level_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    case_status_display = serializers.CharField(source='get_case_status_display', read_only=True)
    data_source_display = serializers.CharField(source='get_data_source_display', read_only=True)

    class Meta:
        model = HealthCaseReport
        fields = [
            'id', 'age_group', 'age_group_display', 'gender', 'gender_display',
            'village', 'village_name', 'block_id', 'block_name',
            'district_id', 'district_name', 'state_id', 'state_name', 'state_code',
            'acute_diarrhea', 'watery_diarrhea_cholera_suspect',
            'typhoid_fever', 'jaundice_hepatitis', 'dysentery', 'severe_vomiting',
            'dehydration_level', 'dehydration_level_display',
            'suspected_water_source', 'suspected_water_source_name',
            'onset_date', 'severity', 'severity_display',
            'case_status', 'case_status_display',
            'reported_by', 'reported_by_name', 'reported_by_role',
            'data_source', 'data_source_display',
            'latitude', 'longitude', 'treatment_notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
