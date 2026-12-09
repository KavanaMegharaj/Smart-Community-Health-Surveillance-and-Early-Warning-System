from django.db import models
from common.models import BaseModel, DataSource
from locations.models import Village


class WeatherRecord(BaseModel):
    """
    Time-series environmental weather measurements fetched from Open-Meteo REST API.
    Zero fabricated data; strictly records actual meteorological values.
    """
    village = models.ForeignKey(Village, on_delete=models.CASCADE, related_name='weather_records')
    recorded_at = models.DateTimeField(db_index=True, help_text="Timestamp of the weather reading")
    data_source = models.CharField(
        max_length=30,
        choices=DataSource.choices,
        default=DataSource.OPEN_METEO
    )
    
    # Meteorological parameters
    temperature_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="2m Air Temperature in °C")
    relative_humidity_percent = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="Relative Humidity (%)")
    precipitation_mm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Precipitation (mm)")
    rain_mm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Rain (mm)")
    surface_pressure_hpa = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Surface Pressure (hPa)")
    soil_temperature_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="0cm Soil Temperature in °C")
    soil_moisture_m3_m3 = models.DecimalField(max_digits=5, decimal_places=3, null=True, blank=True, help_text="0-1cm Soil Moisture (m³/m³)")
    wind_speed_kmh = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="10m Wind Speed (km/h)")
    
    raw_json = models.JSONField(null=True, blank=True, help_text="Complete Open-Meteo API response slice")

    class Meta:
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['village', '-recorded_at']),
        ]

    def __str__(self):
        return f"Weather for {self.village.name} @ {self.recorded_at.strftime('%Y-%m-%d %H:%M')}"
