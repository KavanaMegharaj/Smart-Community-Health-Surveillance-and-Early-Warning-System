from django.contrib import admin
from alerts.models import EarlyWarningAlert


@admin.register(EarlyWarningAlert)
class EarlyWarningAlertAdmin(admin.ModelAdmin):
    list_display = ('title', 'alert_type', 'severity', 'village', 'status', 'created_at', 'acknowledged_by', 'resolved_by')
    list_filter = ('alert_type', 'severity', 'status', 'village__block__district')
    search_fields = ('title', 'description', 'village__name')
