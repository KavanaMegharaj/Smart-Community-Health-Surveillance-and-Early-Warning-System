from django.urls import path, include
from rest_framework.routers import DefaultRouter
from water_quality.views import WaterSourceViewSet, WaterQualityMeasurementViewSet

router = DefaultRouter()
router.register(r'sources', WaterSourceViewSet, basename='water-source')
router.register(r'measurements', WaterQualityMeasurementViewSet, basename='water-measurement')

urlpatterns = [
    path('', include(router.urls)),
]
