from django.urls import path
from weather.views import LiveWeatherAPIView, WeatherHistoryAPIView

urlpatterns = [
    path('live/', LiveWeatherAPIView.as_view(), name='weather-live'),
    path('history/', WeatherHistoryAPIView.as_view(), name='weather-history'),
]
