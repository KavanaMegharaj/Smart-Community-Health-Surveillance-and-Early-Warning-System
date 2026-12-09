from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from accounts.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'role', 'phone_number', 'employee_id', 'assigned_village', 'assigned_phc', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_superuser', 'is_active')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Surveillance Role & Assignments', {
            'fields': ('role', 'phone_number', 'employee_id', 'assigned_village', 'assigned_phc')
        }),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Surveillance Role & Assignments', {
            'fields': ('role', 'phone_number', 'employee_id', 'assigned_village', 'assigned_phc')
        }),
    )
