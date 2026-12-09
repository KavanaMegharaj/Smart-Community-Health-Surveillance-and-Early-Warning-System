from rest_framework import viewsets
from locations.models import State, District, Block, PrimaryHealthCenter, Village
from locations.serializers import (
    StateSerializer,
    DistrictSerializer,
    BlockSerializer,
    PrimaryHealthCenterSerializer,
    VillageSerializer
)
from accounts.permissions import IsRoleOrReadOnly


class StateViewSet(viewsets.ModelViewSet):
    queryset = State.objects.all().prefetch_related('districts')
    serializer_class = StateSerializer
    permission_classes = [IsRoleOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        is_demo = self.request.query_params.get('is_demo_data')
        code = self.request.query_params.get('code')
        if is_demo is not None:
            queryset = queryset.filter(is_demo_data=(is_demo.lower() in ['true', '1']))
        if code:
            queryset = queryset.filter(code__iexact=code)
        return queryset


class DistrictViewSet(viewsets.ModelViewSet):
    queryset = District.objects.all().select_related('state').prefetch_related('blocks')
    serializer_class = DistrictSerializer
    permission_classes = [IsRoleOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        state_id = self.request.query_params.get('state_id')
        state_code = self.request.query_params.get('state_code')
        is_demo = self.request.query_params.get('is_demo_data')
        
        if state_id:
            queryset = queryset.filter(state_id=state_id)
        if state_code:
            queryset = queryset.filter(state__code__iexact=state_code)
        if is_demo is not None:
            queryset = queryset.filter(is_demo_data=(is_demo.lower() in ['true', '1']))
        return queryset


class BlockViewSet(viewsets.ModelViewSet):
    queryset = Block.objects.all().select_related('district', 'district__state').prefetch_related('villages')
    serializer_class = BlockSerializer
    permission_classes = [IsRoleOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        district_id = self.request.query_params.get('district_id')
        state_id = self.request.query_params.get('state_id')
        state_code = self.request.query_params.get('state_code')
        is_demo = self.request.query_params.get('is_demo_data')

        if district_id:
            queryset = queryset.filter(district_id=district_id)
        if state_id:
            queryset = queryset.filter(district__state_id=state_id)
        if state_code:
            queryset = queryset.filter(district__state__code__iexact=state_code)
        if is_demo is not None:
            queryset = queryset.filter(is_demo_data=(is_demo.lower() in ['true', '1']))
        return queryset


class PrimaryHealthCenterViewSet(viewsets.ModelViewSet):
    queryset = PrimaryHealthCenter.objects.all().select_related('block', 'block__district', 'block__district__state')
    serializer_class = PrimaryHealthCenterSerializer
    permission_classes = [IsRoleOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        block_id = self.request.query_params.get('block_id')
        district_id = self.request.query_params.get('district_id')
        state_id = self.request.query_params.get('state_id')
        state_code = self.request.query_params.get('state_code')
        facility_type = self.request.query_params.get('facility_type')
        is_demo = self.request.query_params.get('is_demo_data')

        if block_id:
            queryset = queryset.filter(block_id=block_id)
        if district_id:
            queryset = queryset.filter(block__district_id=district_id)
        if state_id:
            queryset = queryset.filter(block__district__state_id=state_id)
        if state_code:
            queryset = queryset.filter(block__district__state__code__iexact=state_code)
        if facility_type:
            queryset = queryset.filter(facility_type=facility_type.upper())
        if is_demo is not None:
            queryset = queryset.filter(is_demo_data=(is_demo.lower() in ['true', '1']))
        return queryset


class VillageViewSet(viewsets.ModelViewSet):
    queryset = Village.objects.all().select_related(
        'block', 'block__district', 'block__district__state', 'primary_health_center'
    )
    serializer_class = VillageSerializer
    permission_classes = [IsRoleOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        block_id = self.request.query_params.get('block_id')
        district_id = self.request.query_params.get('district_id')
        state_id = self.request.query_params.get('state_id')
        state_code = self.request.query_params.get('state_code')
        phc_id = self.request.query_params.get('phc_id')
        high_risk = self.request.query_params.get('high_risk')
        is_demo = self.request.query_params.get('is_demo_data')

        if block_id:
            queryset = queryset.filter(block_id=block_id)
        if district_id:
            queryset = queryset.filter(block__district_id=district_id)
        if state_id:
            queryset = queryset.filter(block__district__state_id=state_id)
        if state_code:
            queryset = queryset.filter(block__district__state__code__iexact=state_code)
        if phc_id:
            queryset = queryset.filter(primary_health_center_id=phc_id)
        if high_risk is not None:
            queryset = queryset.filter(is_high_risk=(high_risk.lower() in ['true', '1']))
        if is_demo is not None:
            queryset = queryset.filter(is_demo_data=(is_demo.lower() in ['true', '1']))
        return queryset
