from django.urls import path, include
from rest_framework.routers import DefaultRouter
from alerts.views import EarlyWarningAlertViewSet

router = DefaultRouter()
router.register(r'', EarlyWarningAlertViewSet, basename='alert')

urlpatterns = [
    path('', include(router.urls)),
]
