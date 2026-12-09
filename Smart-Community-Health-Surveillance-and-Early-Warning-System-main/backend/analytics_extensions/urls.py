from django.urls import path
from analytics_extensions.views import MLExtensionsRegistryView, VillageOutbreakRiskView

urlpatterns = [
    path('status/', MLExtensionsRegistryView.as_view(), name='ml-extensions-status'),
    path('risk/<uuid:village_id>/', VillageOutbreakRiskView.as_view(), name='village-outbreak-risk'),
]
