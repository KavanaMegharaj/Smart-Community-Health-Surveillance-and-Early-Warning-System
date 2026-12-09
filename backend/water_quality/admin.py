from django.contrib import admin
from water_quality.models import WaterSource, WaterQualityMeasurement


@admin.register(WaterSource)
class WaterSourceAdmin(admin.ModelAdmin):
    list_display = ('name', 'source_type', 'village', 'operational_status', 'data_source', 'latitude', 'longitude', 'is_public_source')
    list_filter = ('source_type', 'operational_status', 'data_source', 'village__block__district')
    search_fields = ('name', 'source_code', 'village__name')


@admin.register(WaterQualityMeasurement)
class WaterQualityMeasurementAdmin(admin.ModelAdmin):
    list_display = ('water_source', 'sample_timestamp', 'data_source', 'test_method', 'ph', 'turbidity_ntu', 'tds_mg_l', 'coliform_present', 'h2s_vial_positive')
    list_filter = ('data_source', 'test_method', 'coliform_present', 'h2s_vial_positive')
    search_fields = ('water_source__name', 'water_source__village__name')
