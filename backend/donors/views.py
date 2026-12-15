from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django_filters import rest_framework as filters

from accounts.permissions import IsAdmin, IsDonor
from blood_requests.models import BloodRequest, DonationHistory, DonorMatch, DonorResponse
from donors.models import DonorProfile
from donors.serializers import (
    AvailabilitySerializer,
    DonorProfileReadSerializer,
    DonorProfileUpdateSerializer,
)


class DonorProfileFilter(filters.FilterSet):
    blood_group = filters.CharFilter(field_name="blood_group")
    division = filters.CharFilter(field_name="division")
    district = filters.CharFilter(field_name="district")
    available = filters.BooleanFilter(field_name="available")

    class Meta:
        model = DonorProfile
        fields = ["blood_group", "division", "district", "available"]


class DonorListView(generics.ListAPIView):
    """Admin-only list of all donors with filters. Public list of donors
    exposes NO contact information (emails/phones)."""
    serializer_class = DonorProfileReadSerializer
    queryset = DonorProfile.objects.select_related("user").all()
    filterset_class = DonorProfileFilter
    permission_classes = [IsAdmin]
    search_fields = ["user__email", "user__full_name", "user__phone", "city"]
    ordering_fields = ["created_at", "rating_avg", "blood_group"]


class MyDonorProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsDonor]

    def get_object(self):
        return get_object_or_404(DonorProfile, user=self.request.user)

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return DonorProfileUpdateSerializer
        return DonorProfileReadSerializer


@api_view(["PATCH"])
@permission_classes([IsDonor])
def update_availability(request):
    profile = get_object_or_404(DonorProfile, user=request.user)
    ser = AvailabilitySerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    profile.available = ser.validated_data["available"]
    profile.save(update_fields=["available", "updated_at"])
    return Response(DonorProfileReadSerializer(profile).data)


@api_view(["GET"])
@permission_classes([IsDonor])
def my_donation_history(request):
    profile = get_object_or_404(DonorProfile, user=request.user)
    rows = (DonationHistory.objects
            .filter(donor=profile)
            .select_related("request", "request__receiver__user")
            .order_by("-donated_at"))
    data = [
        {
            "request_id": r.request.request_id,
            "patient_name": r.request.patient_name,
            "hospital": r.request.hospital_name,
            "hospital_location": r.request.hospital_location,
            "blood_group": r.request.required_blood_group,
            "donated_at": r.donated_at,
            "status": r.request.status,
        }
        for r in rows
    ]
    return Response({"results": data, "count": len(data)})


@api_view(["GET"])
@permission_classes([IsDonor])
def my_incoming_requests(request):
    """List active matches where this donor is a candidate."""
    profile = get_object_or_404(DonorProfile, user=request.user)
    matches = (DonorMatch.objects
               .filter(donor=profile, request__status="pending")
               .select_related("request", "request__receiver__user")
               .order_by("-request__emergency_level", "-request__created_at"))
    data = [
        {
            "match_id": m.id,
            "request_id": m.request.request_id,
            "patient_name": m.request.patient_name,
            "required_blood_group": m.request.required_blood_group,
            "hospital_name": m.request.hospital_name,
            "hospital_location": m.request.hospital_location,
            "emergency_level": m.request.emergency_level,
            "required_date": m.request.required_date,
            "suitability_score": m.suitability_score,
            "my_response": _my_response(m),
        }
        for m in matches
    ]
    return Response({"results": data, "count": len(data)})


def _my_response(match):
    r = getattr(match, "response", None)
    if not r:
        return None
    return {
        "id": r.id,
        "status": r.status,
        "responded_at": r.responded_at,
        "note": r.note,
    }
