from django.contrib import admin
from weather.models import WeatherRecord


@admin.register(WeatherRecord)
class WeatherRecordAdmin(admin.ModelAdmin):
    list_display = ('village', 'recorded_at', 'temperature_c', 'relative_humidity_percent', 'precipitation_mm', 'rain_mm', 'wind_speed_kmh')
    list_filter = ('village__block__district', 'data_source')
    search_fields = ('village__name',)
