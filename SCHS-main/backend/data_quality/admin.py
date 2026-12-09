from django.contrib import admin
from data_quality.models import DataQualityAuditLog


@admin.register(DataQualityAuditLog)
class DataQualityAuditLogAdmin(admin.ModelAdmin):
    list_display = ('entity_type', 'entity_id', 'issue_type', 'severity', 'is_resolved', 'created_at')
    list_filter = ('entity_type', 'issue_type', 'severity', 'is_resolved')
    search_fields = ('entity_id', 'description')
