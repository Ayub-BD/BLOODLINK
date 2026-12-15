from __future__ import annotations

from rest_framework.permissions import BasePermission

from .roles import Role


class IsDonor(BasePermission):
    def has_permission(self, request, view) -> bool:
        u = request.user
        return bool(u and u.is_authenticated and u.role == Role.DONOR)


class IsReceiver(BasePermission):
    def has_permission(self, request, view) -> bool:
        u = request.user
        return bool(u and u.is_authenticated and u.role == Role.RECEIVER)


class IsAdmin(BasePermission):
    """BloodLink admin = Django superuser or staff with role=admin."""

    def has_permission(self, request, view) -> bool:
        u = request.user
        return bool(
            u and u.is_authenticated
            and (u.is_superuser or u.is_staff or u.role == Role.ADMIN)
        )


class IsOwnerOrAdmin(BasePermission):
    """Object-level: only the owner of an object or an admin may act."""

    def has_object_permission(self, request, view, obj) -> bool:
        u = request.user
        if not u or not u.is_authenticated:
            return False
        if u.is_superuser or u.is_staff or u.role == Role.ADMIN:
            return True
        owner = getattr(obj, "user", None)
        return owner is not None and owner == u
