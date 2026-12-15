from __future__ import annotations

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django_filters import rest_framework as filters

from accounts.permissions import IsAdmin, IsOwnerOrAdmin, IsReceiver
from blood_requests.models import BloodRequest, DonationHistory, DonorMatch, DonorResponse
from blood_requests.serializers import (
    BloodRequestCreateSerializer,
    BloodRequestSerializer,
    BloodRequestStatusSerializer,
)


class BloodRequestFilter(filters.FilterSet):
    emergency_level = filters.CharFilter(field_name="emergency_level")
    status = filters.CharFilter(field_name="status")
    required_blood_group = filters.CharFilter(field_name="required_blood_group")
    division = filters.CharFilter(field_name="division")
    district = filters.CharFilter(field_name="district")

    class Meta:
        model = BloodRequest
        fields = ["emergency_level", "status", "required_blood_group",
                  "division", "district"]


class BloodRequestListView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    filterset_class = BloodRequestFilter
    search_fields = ["request_id", "patient_name", "hospital_name"]
    ordering_fields = ["created_at", "required_date", "emergency_level"]

    def get_queryset(self):
        u = self.request.user
        qs = BloodRequest.objects.select_related("receiver__user").all()
        if u.is_superuser or u.is_staff or u.role == "admin":
            return qs
        if u.role == "receiver":
            return qs.filter(receiver__user=u)
        # donors see only requests they are matched to
        return qs.filter(matches__donor__user=u).distinct()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return BloodRequestCreateSerializer
        return BloodRequestSerializer

    def perform_create(self, serializer):
        from receivers.models import ReceiverProfile
        profile = get_object_or_404(ReceiverProfile, user=self.request.user)
        serializer.save(receiver=profile)


class BloodRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = BloodRequestSerializer
    queryset = BloodRequest.objects.select_related("receiver__user").all()

    def get_object(self):
        obj = get_object_or_404(self.queryset, pk=self.kwargs["pk"])
        self.check_object_permissions(self.request, obj)
        return obj

    def perform_update(self, serializer):
        # Only receiver who owns the request or admin may edit fields.
        # Status is NOT changed here.
        u = self.request.user
        instance = serializer.save()
        # audit handled by signal if needed
        return instance


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def change_request_status(request, pk):
    obj = get_object_or_404(BloodRequest, pk=pk)
    u = request.user
    is_admin = u.is_superuser or u.is_staff or u.role == "admin"
    owner = obj.receiver.user == u
    if not (is_admin or owner):
        return Response({"detail": "Not allowed."},
                        status=status.HTTP_403_FORBIDDEN)
    ser = BloodRequestStatusSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    new_status = ser.validated_data["status"]

    # Only an admin (or receiver for cancel) may change to these states.
    if new_status == "fulfilled" and not is_admin:
        return Response({"detail": "Only admin can mark a request fulfilled."},
                        status=status.HTTP_403_FORBIDDEN)
    if new_status == "cancelled" and not (is_admin or owner):
        return Response({"detail": "Not allowed."},
                        status=status.HTTP_403_FORBIDDEN)

    try:
        obj.mark_status(new_status, by_user=u)
    except ValueError as e:
        return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    # If fulfilled and there's an accepted donor response, record donation
    # history + update donor.last_donation_date.
    if new_status == "fulfilled":
        accepted = DonorResponse.objects.filter(
            request=obj, status__in=["accepted", "completed"]
        )
        for resp in accepted:
            DonationHistory.objects.get_or_create(
                donor=resp.donor, request=obj,
                defaults={"recorded_by": u},
            )
            from datetime import date
            resp.donor.last_donation_date = date.today()
            resp.donor.save(update_fields=["last_donation_date", "updated_at"])
            resp.status = DonorResponse.ResponseStatus.COMPLETED
            resp.completed_at = timezone.now()
            resp.save(update_fields=["status", "completed_at"])

        # Notify receiver to leave a review + donor about fulfilment
        from notifications.services import notify
        notify(receiver=obj.receiver.user,
               title=f"Request {obj.request_id} fulfilled",
               body="You can now rate the donor(s) who donated.",
               kind="request_fulfilled", related_request=obj)
        for resp in accepted:
            notify(receiver=resp.donor.user,
                   title=f"Donation completed for {obj.request_id}",
                   body="Thank you for donating. The receiver may rate you.",
                   kind="request_fulfilled", related_request=obj)

    return Response(BloodRequestSerializer(obj).data)
