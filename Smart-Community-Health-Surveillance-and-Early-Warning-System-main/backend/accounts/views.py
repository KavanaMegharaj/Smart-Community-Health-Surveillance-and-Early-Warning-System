from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from accounts.models import UserRole
from accounts.serializers import (
    UserSerializer,
    UserRegistrationSerializer,
    CustomTokenObtainPairSerializer
)
from accounts.permissions import IsAdminUserRole

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    Administrator endpoint for managing system users, assigning roles and villages.
    """
    queryset = User.objects.all().select_related('assigned_village', 'assigned_phc').order_by('-created_at')
    permission_classes = [IsAdminUserRole]

    def get_serializer_class(self):
        if self.action == 'create':
            return UserRegistrationSerializer
        return UserSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        role = self.request.query_params.get('role')
        if role and role in UserRole.values:
            queryset = queryset.filter(role=role)
        village_id = self.request.query_params.get('village_id')
        if village_id:
            queryset = queryset.filter(assigned_village_id=village_id)
        return queryset
