from django.urls import path, include
from rest_framework.routers import DefaultRouter
from surveillance.views import HealthCaseReportViewSet, SurveillanceAnalyticsView

router = DefaultRouter()
router.register(r'cases', HealthCaseReportViewSet, basename='health-case')

urlpatterns = [
    path('analytics/', SurveillanceAnalyticsView.as_view(), name='surveillance-analytics'),
    path('', include(router.urls)),
]
