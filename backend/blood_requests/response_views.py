from __future__ import annotations

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsAdmin, IsDonor
from blood_requests.models import DonorMatch, DonorResponse
from blood_requests.serializers import (
    DonorResponseCreateSerializer,
    DonorResponseSerializer,
)
from notifications.services import notify


class DonorResponseListView(generics.ListAPIView):
    serializer_class = DonorResponseSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["status", "donor", "request"]
    search_fields = ["request__request_id"]
    ordering_fields = ["created_at", "responded_at"]

    def get_queryset(self):
        u = self.request.user
        qs = DonorResponse.objects.select_related(
            "donor__user", "request__receiver__user"
        )
        if u.is_superuser or u.is_staff or u.role == "admin":
            return qs
        if u.role == "donor":
            return qs.filter(donor__user=u)
        if u.role == "receiver":
            return qs.filter(request__receiver__user=u)
        return qs.none()


class DonorResponseDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = DonorResponseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return DonorResponse.objects.select_related(
            "donor__user", "request__receiver__user"
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        u = request.user
        # Only the donor can change their own response.
        if instance.donor.user != u and not (u.is_superuser or u.is_staff or u.role == "admin"):
            return Response({"detail": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        new_status = request.data.get("status")
        valid = {"accepted", "rejected", "completed", "pending"}
        if new_status and new_status not in valid:
            return Response({"detail": "Invalid status."},
                            status=status.HTTP_400_BAD_REQUEST)
        if new_status:
            instance.status = new_status
            instance.responded_at = timezone.now()
            if new_status == "completed":
                instance.completed_at = timezone.now()
            instance.save(update_fields=["status", "responded_at", "completed_at"])

            # Notify the receiver
            notify(
                receiver=instance.request.receiver.user,
                title=f"Donor responded: {instance.donor.user.full_name or 'A donor'}",
                body=f"Status: {new_status}. Request {instance.request.request_id}",
                kind="donor_response",
                related_request=instance.request,
            )
        if "note" in request.data:
            instance.note = request.data["note"]
            instance.save(update_fields=["note"])
        return Response(DonorResponseSerializer(instance).data)


@api_view(["POST"])
@permission_classes([IsDonor])
def create_response(request):
    ser = DonorResponseCreateSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    match = ser.validated_data["match"]
    new_status = ser.validated_data["status"]
    note = ser.validated_data.get("note", "")

    profile = getattr(request.user, "donor_profile", None)
    if not profile or match.donor_id != profile.id:
        return Response({"detail": "This match is not yours."},
                        status=status.HTTP_403_FORBIDDEN)

    obj, created = DonorResponse.objects.update_or_create(
        match=match,
        defaults={
            "donor": profile,
            "request": match.request,
            "status": new_status,
            "responded_at": timezone.now(),
            "completed_at": timezone.now() if new_status == "completed" else None,
            "note": note,
        },
    )
    notify(
        receiver=match.request.receiver.user,
        title=f"Donor responded: {profile.user.full_name or 'A donor'}",
        body=f"Status: {new_status}. Request {match.request.request_id}",
        kind="donor_response",
        related_request=match.request,
    )
    return Response(DonorResponseSerializer(obj).data,
                    status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
