import secrets
import hashlib
import hmac
from django.db import models
from common.models import BaseModel
from water_quality.models import WaterSource


class SensorNodeStatus(models.TextChoices):
    ONLINE = 'ONLINE', 'Online / Active'
    OFFLINE = 'OFFLINE', 'Offline / No Heartbeat'
    FAULTY = 'FAULTY', 'Hardware / Calibration Fault'
    LOW_BATTERY = 'LOW_BATTERY', 'Low Battery Warning'
    MAINTENANCE = 'MAINTENANCE', 'Under Maintenance'


def generate_node_token():
    return secrets.token_hex(20)


class SensorNode(BaseModel):
    device_id = models.CharField(max_length=50, unique=True, help_text="Hardware MAC / Serial ID (e.g. ESP32-WQ-001)")
    name = models.CharField(max_length=120, help_text="Friendly label (e.g. Sonachura Market Sensor)")
    water_source = models.ForeignKey(WaterSource, on_delete=models.CASCADE, related_name='iot_sensors')
    hardware_model = models.CharField(max_length=80, default="ESP32-WROOM-32 + DFROBOT Sensors")
    firmware_version = models.CharField(max_length=30, default="v1.0.0")
    status = models.CharField(
        max_length=30,
        choices=SensorNodeStatus.choices,
        default=SensorNodeStatus.OFFLINE
    )
    battery_percentage = models.PositiveSmallIntegerField(null=True, blank=True)
    signal_rssi_dbm = models.IntegerField(null=True, blank=True, help_text="Cellular / LoRa / WiFi RSSI in dBm")
    last_telemetry_at = models.DateTimeField(null=True, blank=True)
    auth_token = models.CharField(
        max_length=64,
        default=generate_node_token,
        unique=True,
        help_text="Secret device token sent in X-Sensor-Token header"
    )
    auth_token_hash = models.CharField(
        max_length=64,
        blank=True,
        null=True,
        help_text="SHA-256 hash for secure constant-time token verification"
    )

    class Meta:
        ordering = ['device_id']

    def save(self, *args, **kwargs):
        if self.auth_token and not self.auth_token_hash:
            self.auth_token_hash = self.hash_token(self.auth_token)
        super().save(*args, **kwargs)

    @staticmethod
    def hash_token(raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()

    def verify_token(self, raw_token: str) -> bool:
        if not raw_token:
            return False
        computed_hash = self.hash_token(raw_token)
        if self.auth_token_hash:
            return hmac.compare_digest(self.auth_token_hash, computed_hash)
        return hmac.compare_digest(self.auth_token, raw_token)

    def __str__(self):
        return f"{self.device_id} ({self.name}) - [{self.get_status_display()}]"


class SensorTelemetry(BaseModel):
    """
    Time-series IoT sensor telemetry records.
    Strictly accepts real measurements from registered hardware devices.
    """
    sensor_node = models.ForeignKey(SensorNode, on_delete=models.CASCADE, related_name='telemetry_logs')
    timestamp = models.DateTimeField(db_index=True, help_text="Device reading timestamp (UTC/IST)")
    
    # Sensor probe readings
    ph = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    turbidity_ntu = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    temperature_c = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    
    # Device Diagnostics
    battery_voltage = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    signal_rssi = models.IntegerField(null=True, blank=True)
    raw_payload = models.JSONField(null=True, blank=True, help_text="Unprocessed JSON payload from IoT device")

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['sensor_node', '-timestamp']),
        ]

    def __str__(self):
        return f"Telemetry from {self.sensor_node.device_id} @ {self.timestamp.strftime('%Y-%m-%d %H:%M:%S')}"
