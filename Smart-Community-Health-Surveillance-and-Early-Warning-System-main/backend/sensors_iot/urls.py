from django.urls import path, include
from rest_framework.routers import DefaultRouter
from sensors_iot.views import SensorNodeViewSet, SensorTelemetryViewSet, SensorIngestAPIView

router = DefaultRouter()
router.register(r'nodes', SensorNodeViewSet, basename='sensor-node')
router.register(r'telemetry', SensorTelemetryViewSet, basename='sensor-telemetry')

urlpatterns = [
    path('ingest/', SensorIngestAPIView.as_view(), name='sensor-telemetry-ingest'),
    path('', include(router.urls)),
]
