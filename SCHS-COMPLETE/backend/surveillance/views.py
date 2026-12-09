from datetime import timedelta
from django.utils import timezone
from django.db.models import Count, Q
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from surveillance.models import HealthCaseReport, AgeGroup, CaseSeverity, CaseStatus
from surveillance.serializers import HealthCaseReportSerializer
from alerts.services import evaluate_health_case_cluster_alert
from accounts.permissions import IsASHAWorker, IsHealthOfficer, IsAdminUserRole


class HealthCaseReportViewSet(viewsets.ModelViewSet):
    """
    Syndromic health case reporting and tracking endpoint.
    ASHA workers submit field reports; Health Officers and Admins monitor epidemiology and take action.
    """
    queryset = HealthCaseReport.objects.all().select_related(
        'village', 'village__block', 'village__block__district', 'village__block__district__state',
        'suspected_water_source', 'reported_by'
    ).order_by('-created_at')
    serializer_class = HealthCaseReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        
        # If ASHA worker requests their own submissions
        mine = self.request.query_params.get('mine')
        if mine and mine.lower() in ['true', '1']:
            queryset = queryset.filter(reported_by=user)
            
        village_id = self.request.query_params.get('village_id')
        block_id = self.request.query_params.get('block_id')
        district_id = self.request.query_params.get('district_id')
        state_id = self.request.query_params.get('state_id')
        state_code = self.request.query_params.get('state_code')
        age_group = self.request.query_params.get('age_group')
        severity = self.request.query_params.get('severity')
        case_status = self.request.query_params.get('case_status')
        water_source_id = self.request.query_params.get('water_source_id')
        
        if village_id:
            queryset = queryset.filter(village_id=village_id)
        if block_id:
            queryset = queryset.filter(village__block_id=block_id)
        if district_id:
            queryset = queryset.filter(village__block__district_id=district_id)
        if state_id:
            queryset = queryset.filter(village__block__district__state_id=state_id)
        if state_code:
            queryset = queryset.filter(village__block__district__state__code__iexact=state_code)
        if age_group:
            queryset = queryset.filter(age_group=age_group)
        if severity:
            queryset = queryset.filter(severity=severity)
        if case_status:
            queryset = queryset.filter(case_status=case_status)
        if water_source_id:
            queryset = queryset.filter(suspected_water_source_id=water_source_id)
            
        return queryset

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        village = serializer.validated_data.get('village')
        lat = serializer.validated_data.get('latitude')
        lng = serializer.validated_data.get('longitude')
        
        # Default coordinates to village centroid if not device GPS tagged
        if not lat and village:
            lat = village.latitude
        if not lng and village:
            lng = village.longitude

        case_report = serializer.save(
            reported_by=user,
            latitude=lat,
            longitude=lng
        )
        # Check and trigger outbreak cluster alerts
        evaluate_health_case_cluster_alert(case_report)

    @action(detail=True, methods=['post'], url_path='update-status')
    def update_status(self, request, pk=None):
        """
        Allows Health Officers or Admins to update case status and record clinical review notes.
        """
        case_report = self.get_object()
        new_status = request.data.get('case_status')
        treatment_notes = request.data.get('treatment_notes')

        if new_status and new_status in CaseStatus.values:
            case_report.case_status = new_status

        if treatment_notes:
            existing = case_report.treatment_notes or ""
            reviewer = request.user.username if request.user.is_authenticated else "Officer"
            timestamp = timezone.now().strftime("%Y-%m-%d %H:%M")
            case_report.treatment_notes = f"{existing}\n[{timestamp} by {reviewer}]: {treatment_notes}".strip()

        case_report.save()
        return Response(HealthCaseReportSerializer(case_report).data, status=status.HTTP_200_OK)


class SurveillanceAnalyticsView(APIView):
    """
    Epidemiological surveillance metrics for Health Officers and Admins.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        start_date = timezone.now() - timedelta(days=days)
        
        queryset = HealthCaseReport.objects.filter(created_at__gte=start_date)
        
        village_id = request.query_params.get('village_id')
        block_id = request.query_params.get('block_id')
        district_id = request.query_params.get('district_id')
        state_code = request.query_params.get('state_code')

        if village_id:
            queryset = queryset.filter(village_id=village_id)
        if block_id:
            queryset = queryset.filter(village__block_id=block_id)
        if district_id:
            queryset = queryset.filter(village__block__district_id=district_id)
        if state_code:
            queryset = queryset.filter(village__block__district__state__code__iexact=state_code)

        total_cases = queryset.count()
        
        # Symptoms breakdown
        symptoms_agg = queryset.aggregate(
            acute_diarrhea=Count('id', filter=Q(acute_diarrhea=True)),
            cholera_suspect=Count('id', filter=Q(watery_diarrhea_cholera_suspect=True)),
            typhoid=Count('id', filter=Q(typhoid_fever=True)),
            jaundice=Count('id', filter=Q(jaundice_hepatitis=True)),
            dysentery=Count('id', filter=Q(dysentery=True)),
            severe_vomiting=Count('id', filter=Q(severe_vomiting=True)),
        )

        # Age group distribution
        age_group_counts = list(
            queryset.values('age_group')
            .annotate(count=Count('id'))
            .order_by('age_group')
        )

        # Severity breakdown
        severity_counts = list(
            queryset.values('severity')
            .annotate(count=Count('id'))
            .order_by('severity')
        )

        # Village distribution
        village_counts = list(
            queryset.values('village__name', 'village__id')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
        )

        return Response({
            'window_days': days,
            'total_cases': total_cases,
            'symptoms': symptoms_agg,
            'age_distribution': age_group_counts,
            'severity_distribution': severity_counts,
            'top_villages': village_counts
        })
