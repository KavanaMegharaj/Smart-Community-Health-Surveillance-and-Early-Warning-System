from datetime import timedelta
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from locations.models import Village
from weather.models import WeatherRecord
from weather.serializers import WeatherRecordSerializer
from weather.services.open_meteo import OpenMeteoService


class LiveWeatherAPIView(APIView):
    """
    Fetches real-time weather data for a village from Open-Meteo REST API.
    Zero fabricated data; queries official Open-Meteo meteorological endpoints.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        village_id = request.query_params.get('village_id')
        if not village_id:
            return Response(
                {"error": "Query parameter 'village_id' is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            village = Village.objects.get(id=village_id)
        except Village.DoesNotExist:
            return Response(
                {"error": f"Village with id '{village_id}' not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        weather_result = OpenMeteoService.fetch_weather_for_village(village, cache_to_db=True)
        if not weather_result.get("success"):
            return Response(weather_result, status=status.HTTP_502_BAD_GATEWAY)

        return Response(weather_result, status=status.HTTP_200_OK)


class WeatherHistoryAPIView(APIView):
    """
    Retrieves time-series historical weather data for a village.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        village_id = request.query_params.get('village_id')
        if not village_id:
            return Response(
                {"error": "Query parameter 'village_id' is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        days = int(request.query_params.get('days', 7))
        start_time = timezone.now() - timedelta(days=days)

        records = WeatherRecord.objects.filter(
            village_id=village_id,
            recorded_at__gte=start_time
        ).order_by('recorded_at')

        serializer = WeatherRecordSerializer(records, many=True)
        return Response({
            "village_id": village_id,
            "days": days,
            "total_records": records.count(),
            "results": serializer.data
        })
