from django.contrib import admin
from surveillance.models import HealthCaseReport


@admin.register(HealthCaseReport)
class HealthCaseReportAdmin(admin.ModelAdmin):
    list_display = ('id', 'village', 'age_group', 'gender', 'onset_date', 'severity', 'case_status', 'reported_by', 'created_at')
    list_filter = ('severity', 'case_status', 'age_group', 'gender', 'village__block__district')
    search_fields = ('village__name', 'treatment_notes')
