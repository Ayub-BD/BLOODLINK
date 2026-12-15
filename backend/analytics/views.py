from __future__ import annotations

from django.db.models import Avg, Count, Q
from rest_framework import generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdmin
from accounts.serializers import UserSerializer
from analytics.models import AdminActivityLog, AdminFollowUp
from analytics.services import avg_donor_response_hours, log_admin_action
from blood_requests.models import (
    BloodRequest,
    DonationHistory,
    DonorMatch,
    DonorResponse,
)
from blood_requests.serializers import BloodRequestSerializer
from django_filters import rest_framework as filters
from donors.models import DonorProfile
from donors.serializers import DonorProfileReadSerializer
from receivers.models import ReceiverProfile
from receivers.serializers import ReceiverProfileReadSerializer


# ---------------------------------------------------------------------------
# Dashboard / analytics
# ---------------------------------------------------------------------------
@api_view(["GET"])
@permission_classes([IsAdmin])
def dashboard(request):
    """Live database statistics for the custom admin dashboard."""
    donors_qs = DonorProfile.objects.all()
    receivers_qs = ReceiverProfile.objects.all()
    requests_qs = BloodRequest.objects.all()

    donors_total = donors_qs.count()
    receivers_total = receivers_qs.count()
    requests_total = requests_qs.count()
    active_requests = requests_qs.filter(status="pending").count()
    critical_requests = requests_qs.filter(
        status="pending", emergency_level="critical"
    ).count()
    fulfilled_requests = requests_qs.filter(status="fulfilled").count()
    cancelled_requests = requests_qs.filter(status="cancelled").count()
    total_donations = DonationHistory.objects.count()
    successful_matches = DonorResponse.objects.filter(status="completed").count()
    avg_response_hours = avg_donor_response_hours()

    # Donor availability split
    available_donors = donors_qs.filter(available=True).count()
    unavailable_donors = donors_qs.filter(available=False).count()

    # Requests by blood group
    by_bg = list(
        requests_qs.values("required_blood_group").annotate(
            count=Count("id")
        ).order_by("required_blood_group")
    )

    # Requests by emergency level
    by_emergency = list(
        requests_qs.values("emergency_level").annotate(count=Count("id"))
    )

    # Donors by blood group
    donors_by_bg = list(
        donors_qs.values("blood_group").annotate(count=Count("id"))
    )

    return Response({
        "donors_total": donors_total,
        "receivers_total": receivers_total,
        "requests_total": requests_total,
        "active_requests": active_requests,
        "critical_requests": critical_requests,
        "fulfilled_requests": fulfilled_requests,
        "cancelled_requests": cancelled_requests,
        "total_donations": total_donations,
        "successful_matches": successful_matches,
        "avg_donor_response_hours": avg_response_hours,
        "available_donors": available_donors,
        "unavailable_donors": unavailable_donors,
        "requests_by_blood_group": by_bg,
        "requests_by_emergency": by_emergency,
        "donors_by_blood_group": donors_by_bg,
    })


# ---------------------------------------------------------------------------
# Donor management
# ---------------------------------------------------------------------------
class AdminDonorListFilter(filters.FilterSet):
    blood_group = filters.CharFilter(field_name="blood_group")
    division = filters.CharFilter(field_name="division")
    district = filters.CharFilter(field_name="district")
    available = filters.BooleanFilter(field_name="available")

    class Meta:
        model = DonorProfile
        fields = ["blood_group", "division", "district", "available"]


class AdminDonorListView(generics.ListAPIView):
    serializer_class = DonorProfileReadSerializer
    queryset = DonorProfile.objects.select_related("user").all()
    filterset_class = AdminDonorListFilter
    permission_classes = [IsAdmin]
    search_fields = ["user__email", "user__full_name", "user__phone", "city"]
    ordering_fields = ["created_at", "rating_avg", "blood_group", "available"]


@api_view(["PATCH"])
@permission_classes([IsAdmin])
def toggle_donor_suspension(request, pk):
    from django.shortcuts import get_object_or_404
    donor = get_object_or_404(DonorProfile, pk=pk)
    user = donor.user
    user.is_suspended = not user.is_suspended
    user.is_active = not user.is_suspended
    user.save(update_fields=["is_suspended", "is_active"])
    log_admin_action(
        actor=request.user,
        action="donor_account_change",
        target_user=user,
        detail=f"{'Suspended' if user.is_suspended else 'Reactivated'} donor {user.email}",
    )
    return Response({"detail": "updated", "is_suspended": user.is_suspended})


# ---------------------------------------------------------------------------
# Receiver management
# ---------------------------------------------------------------------------
class AdminReceiverListView(generics.ListAPIView):
    serializer_class = ReceiverProfileReadSerializer
    queryset = ReceiverProfile.objects.select_related("user").all()
    permission_classes = [IsAdmin]
    search_fields = ["user__email", "user__full_name", "user__phone"]


# ---------------------------------------------------------------------------
# Request management
# ---------------------------------------------------------------------------
class AdminRequestFilter(filters.FilterSet):
    emergency_level = filters.CharFilter(field_name="emergency_level")
    status = filters.CharFilter(field_name="status")
    required_blood_group = filters.CharFilter(field_name="required_blood_group")

    class Meta:
        model = BloodRequest
        fields = ["emergency_level", "status", "required_blood_group"]


class AdminRequestListView(generics.ListAPIView):
    serializer_class = BloodRequestSerializer
    queryset = BloodRequest.objects.select_related("receiver__user").all()
    filterset_class = AdminRequestFilter
    permission_classes = [IsAdmin]
    search_fields = ["request_id", "patient_name", "hospital_name"]
    ordering_fields = ["created_at", "required_date", "emergency_level"]


# ---------------------------------------------------------------------------
# Delayed donor response management
# ---------------------------------------------------------------------------
@api_view(["GET"])
@permission_classes([IsAdmin])
def delayed_responses(request):
    """Highlight donor responses where the donor has not yet responded after
    the configured timeout window, or whose match is still pending."""
    from datetime import timedelta
    from django.utils import timezone as djtz
    from django.conf import settings as djsettings

    threshold = djtz.now() - timedelta(hours=djsettings.DONOR_RESPONSE_TIMEOUT_HOURS)
    rows = (DonorMatch.objects
            .filter(request__status="pending")
            .filter(
                Q(response__isnull=True) |
                Q(response__status="pending", response__created_at__lte=threshold)
            )
            .select_related("donor__user", "request__receiver__user")
            .order_by("request__created_at"))

    data = [
        {
            "match_id": m.id,
            "request_id": m.request.request_id,
            "patient_name": m.request.patient_name,
            "emergency_level": m.request.emergency_level,
            "donor_name": m.donor.user.full_name or m.donor.user.email,
            "donor_email": m.donor.user.email,
            "donor_phone": m.donor.user.phone,
            "receiver_email": m.request.receiver.user.email,
            "receiver_phone": m.request.receiver.user.phone,
            "request_created_at": m.request.created_at,
            "match_created_at": m.created_at,
        }
        for m in rows
    ]
    return Response({"count": len(data), "results": data})


@api_view(["POST"])
@permission_classes([IsAdmin])
def create_follow_up(request):
    from django.shortcuts import get_object_or_404
    match_id = request.data.get("match_id")
    channel = request.data.get("channel", "call")
    outcome = request.data.get("outcome", "")
    detail = request.data.get("detail", "")
    match = get_object_or_404(DonorMatch, pk=match_id)
    log = log_admin_action(
        actor=request.user,
        action="admin_follow_up",
        target_user=match.donor.user,
        related_request=match.request,
        detail=detail or f"Follow-up via {channel}: {outcome}",
    )
    follow = AdminFollowUp.objects.create(log=log, channel=channel, outcome=outcome)
    from notifications.services import notify
    notify(
        receiver=match.donor.user,
        title=f"Admin follow-up: {match.request.request_id}",
        body=detail or outcome or "An admin has contacted you about a blood request.",
        kind="admin_follow_up",
        related_request=match.request,
    )
    return Response({
        "id": follow.id,
        "channel": follow.channel,
        "outcome": follow.outcome,
        "detail": log.detail,
    })


# ---------------------------------------------------------------------------
# Activity logs
# ---------------------------------------------------------------------------
@api_view(["GET"])
@permission_classes([IsAdmin])
def activity_logs(request):
    rows = (AdminActivityLog.objects
            .select_related("actor", "target_user", "related_request")
            .order_by("-created_at")[:200])
    data = [
        {
            "id": r.id,
            "actor": r.actor.email if r.actor else None,
            "action": r.action,
            "detail": r.detail,
            "target_user": r.target_user.email if r.target_user else None,
            "related_request": r.related_request.request_id if r.related_request else None,
            "created_at": r.created_at,
        }
        for r in rows
    ]
    return Response({"results": data, "count": len(data)})
