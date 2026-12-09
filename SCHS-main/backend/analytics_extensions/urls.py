from django.urls import path
from analytics_extensions.views import MLExtensionsRegistryView

urlpatterns = [
    path('status/', MLExtensionsRegistryView.as_view(), name='ml-extensions-status'),
]
