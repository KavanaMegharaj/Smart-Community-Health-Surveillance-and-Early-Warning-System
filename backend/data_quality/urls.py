from django.urls import path, include
from rest_framework.routers import DefaultRouter
from data_quality.views import DataQualitySummaryAPIView, DataQualityAuditLogViewSet, RunAuditAPIView

router = DefaultRouter()
router.register(r'logs', DataQualityAuditLogViewSet, basename='data-quality-log')

urlpatterns = [
    path('summary/', DataQualitySummaryAPIView.as_view(), name='data-quality-summary'),
    path('run-audit/', RunAuditAPIView.as_view(), name='data-quality-run-audit'),
    path('', include(router.urls)),
]
