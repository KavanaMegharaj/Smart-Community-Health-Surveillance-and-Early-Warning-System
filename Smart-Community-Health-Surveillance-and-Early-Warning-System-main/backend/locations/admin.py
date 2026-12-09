from django.contrib import admin
from locations.models import State, District, Block, PrimaryHealthCenter, Village


@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'created_at')
    search_fields = ('name', 'code')


@admin.register(District)
class DistrictAdmin(admin.ModelAdmin):
    list_display = ('name', 'state', 'code', 'created_at')
    list_filter = ('state',)
    search_fields = ('name', 'code')


@admin.register(Block)
class BlockAdmin(admin.ModelAdmin):
    list_display = ('name', 'district', 'code', 'created_at')
    list_filter = ('district__state', 'district')
    search_fields = ('name', 'code')


@admin.register(PrimaryHealthCenter)
class PrimaryHealthCenterAdmin(admin.ModelAdmin):
    list_display = ('name', 'facility_type', 'block', 'contact_number', 'in_charge_name', 'latitude', 'longitude')
    list_filter = ('facility_type', 'block__district')
    search_fields = ('name', 'in_charge_name')


@admin.register(Village)
class VillageAdmin(admin.ModelAdmin):
    list_display = ('name', 'block', 'primary_health_center', 'population', 'is_high_risk', 'latitude', 'longitude')
    list_filter = ('is_high_risk', 'block__district')
    search_fields = ('name', 'census_village_code')
