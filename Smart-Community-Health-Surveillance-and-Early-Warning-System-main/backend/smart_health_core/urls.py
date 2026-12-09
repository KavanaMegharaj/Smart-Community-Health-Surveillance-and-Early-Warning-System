from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/locations/', include('locations.urls')),
    path('api/v1/water/', include('water_quality.urls')),
    path('api/v1/surveillance/', include('surveillance.urls')),
    path('api/v1/sensors/', include('sensors_iot.urls')),
    path('api/v1/alerts/', include('alerts.urls')),
    path('api/v1/analytics/extensions/', include('analytics_extensions.urls')),
    path('api/v1/weather/', include('weather.urls')),
    path('api/v1/data-quality/', include('data_quality.urls')),
]
