from rest_framework.permissions import BasePermission
from accounts.models import UserRole


class IsAdminUserRole(BasePermission):
    """
    Allows access only to authenticated users with ADMIN role or superusers.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.ADMIN or request.user.is_superuser or request.user.is_staff)
        )


class IsASHAWorker(BasePermission):
    """
    Allows access to ASHA workers and Administrators.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.ASHA_WORKER or request.user.role == UserRole.ADMIN or request.user.is_superuser)
        )


class IsHealthOfficer(BasePermission):
    """
    Allows access to Health Officers and Administrators.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.HEALTH_OFFICER or request.user.role == UserRole.ADMIN or request.user.is_superuser)
        )


class IsRoleOrReadOnly(BasePermission):
    """
    Authenticated users can read, but modification requires Admin or specific role.
    """
    def has_permission(self, request, view):
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return bool(request.user and request.user.is_authenticated)
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.ADMIN or request.user.is_superuser)
        )
