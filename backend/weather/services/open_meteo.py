import logging
import requests
from datetime import datetime, timezone as dt_timezone
from django.utils import timezone
from weather.models import WeatherRecord
from locations.models import Village
from alerts.models import EarlyWarningAlert, AlertType, AlertSeverity, AlertStatus

logger = logging.getLogger(__name__)

OPEN_METEO_API_URL = "https://api.open-meteo.com/v1/forecast"


class OpenMeteoService:
    """
    Live Open-Meteo Weather API Integration Service.
    Queries the official Open-Meteo endpoint using exact village coordinates.
    Zero data fabrication; returns strictly verified meteorological data.
    """

    @classmethod
    def fetch_weather_for_village(cls, village: Village, cache_to_db: bool = True) -> dict:
        lat = float(village.latitude)
        lng = float(village.longitude)

        params = {
            "latitude": lat,
            "longitude": lng,
            "current": [
                "temperature_2m",
                "relative_humidity_2m",
                "precipitation",
                "rain",
                "surface_pressure",
                "wind_speed_10m",
            ],
            "hourly": [
                "temperature_2m",
                "relative_humidity_2m",
                "precipitation",
                "rain",
                "surface_pressure",
                "soil_temperature_0cm",
                "soil_moisture_0_to_1cm",
                "wind_speed_10m",
            ],
            "daily": [
                "temperature_2m_max",
                "temperature_2m_min",
                "precipitation_sum",
                "rain_sum",
                "wind_speed_10m_max",
            ],
            "timezone": "Asia/Kolkata",
            "forecast_days": 7,
        }

        try:
            response = requests.get(OPEN_METEO_API_URL, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
        except Exception as err:
            logger.error(f"Open-Meteo API query failed for village {village.name}: {err}")
            return {
                "success": False,
                "error": f"Failed to fetch live weather from Open-Meteo: {str(err)}",
                "village_id": str(village.id),
                "village_name": village.name
            }

        # Parse current values
        current_data = data.get("current", {})
        time_str = current_data.get("time")
        recorded_at = timezone.now()
        if time_str:
            try:
                recorded_at = datetime.fromisoformat(time_str).replace(tzinfo=dt_timezone.utc)
            except Exception:
                recorded_at = timezone.now()

        temp = current_data.get("temperature_2m")
        humidity = current_data.get("relative_humidity_2m")
        precip = current_data.get("precipitation")
        rain = current_data.get("rain")
        pressure = current_data.get("surface_pressure")
        wind = current_data.get("wind_speed_10m")

        # Extract latest soil parameters from hourly data if available
        soil_temp = None
        soil_moisture = None
        hourly_data = data.get("hourly", {})
        if hourly_data.get("soil_temperature_0cm"):
            soil_temp = hourly_data["soil_temperature_0cm"][0]
        if hourly_data.get("soil_moisture_0_to_1cm"):
            soil_moisture = hourly_data["soil_moisture_0_to_1cm"][0]

        # Cache in PostgreSQL database
        weather_record = None
        if cache_to_db:
            weather_record = WeatherRecord.objects.create(
                village=village,
                recorded_at=recorded_at,
                temperature_c=temp,
                relative_humidity_percent=humidity,
                precipitation_mm=precip,
                rain_mm=rain,
                surface_pressure_hpa=pressure,
                soil_temperature_c=soil_temp,
                soil_moisture_m3_m3=soil_moisture,
                wind_speed_kmh=wind,
                raw_json=current_data
            )

            # Evaluate Extreme Weather & Flood Contamination Risk
            daily_data = data.get("daily", {})
            precip_sums = daily_data.get("precipitation_sum", [])
            if precip_sums and precip_sums[0] and float(precip_sums[0]) >= 50.0:
                # Heavy rainfall trigger (> 50mm in 24h)
                cls._trigger_extreme_weather_alert(village, float(precip_sums[0]), current_data)

        return {
            "success": True,
            "village_id": str(village.id),
            "village_name": village.name,
            "coordinates": {"latitude": lat, "longitude": lng},
            "elevation_m": data.get("elevation"),
            "current": {
                "recorded_at": recorded_at.isoformat(),
                "temperature_c": temp,
                "relative_humidity_percent": humidity,
                "precipitation_mm": precip,
                "rain_mm": rain,
                "surface_pressure_hpa": pressure,
                "wind_speed_kmh": wind,
                "soil_temperature_c": soil_temp,
                "soil_moisture_m3_m3": soil_moisture,
            },
            "daily_forecast": daily_data,
            "record_id": str(weather_record.id) if weather_record else None
        }

    @classmethod
    def _trigger_extreme_weather_alert(cls, village: Village, precip_24h_mm: float, current_data: dict):
        """
        Creates an EarlyWarningAlert if extreme precipitation exceeds safety thresholds.
        """
        existing = EarlyWarningAlert.objects.filter(
            village=village,
            alert_type=AlertType.EXTREME_WEATHER_FLOOD_RISK,
            status__in=[AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED],
            created_at__gte=timezone.now() - timezone.timedelta(hours=24)
        ).first()

        if not existing:
            severity = AlertSeverity.CRITICAL if precip_24h_mm >= 100.0 else AlertSeverity.HIGH
            EarlyWarningAlert.objects.create(
                alert_type=AlertType.EXTREME_WEATHER_FLOOD_RISK,
                severity=severity,
                title=f"Extreme Rainfall ({precip_24h_mm} mm) - Contamination Risk in {village.name}",
                description=(
                    f"Live Open-Meteo meteorological feed reports {precip_24h_mm} mm precipitation in 24h. "
                    f"High probability of surface runoff inundating low-lying shallow water sources and open wells. "
                    f"Precautionary boiling/chlorination advisory recommended."
                ),
                village=village,
                trigger_data={
                    "precip_24h_mm": precip_24h_mm,
                    "current_weather": current_data,
                    "source": "OPEN_METEO"
                },
                status=AlertStatus.ACTIVE
            )
