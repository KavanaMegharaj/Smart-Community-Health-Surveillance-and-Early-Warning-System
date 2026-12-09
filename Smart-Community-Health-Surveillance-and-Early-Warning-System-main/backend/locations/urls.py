from django.urls import path, include
from rest_framework.routers import DefaultRouter
from locations.views import (
    StateViewSet,
    DistrictViewSet,
    BlockViewSet,
    PrimaryHealthCenterViewSet,
    VillageViewSet
)

router = DefaultRouter()
router.register(r'states', StateViewSet, basename='state')
router.register(r'districts', DistrictViewSet, basename='district')
router.register(r'blocks', BlockViewSet, basename='block')
router.register(r'phcs', PrimaryHealthCenterViewSet, basename='phc')
router.register(r'villages', VillageViewSet, basename='village')

urlpatterns = [
    path('', include(router.urls)),
]
