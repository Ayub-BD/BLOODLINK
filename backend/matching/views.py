from __future__ import annotations

from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsAdmin
from analytics.services import log_admin_action
from blood_requests.models import BloodRequest, DonorMatch
from matching.engine import run_match_for_request


def _can_view_contacts(request, blood_request) -> bool:
    """Receiver who owns the request, or an admin, may see donor contact info
    for eligible donors who consented to sharing."""
    u = request.user
    if u.is_superuser or u.is_staff or u.role == "admin":
        return True
    if u.role == "receiver" and blood_request.receiver.user_id == u.id:
        return True
    return False


def _filter_results(payload: dict, *, hide_contact: bool) -> dict:
    """Mask contact info when not authorised."""
    if hide_contact:
        for d in payload.get("ranked_donors", []):
            d.pop("contact", None)
    return payload


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def match_detail(request, request_id: int):
    """GET /api/matching/{request_id}/

    Returns the matching result. Authorised receivers (owner of the request)
    and admins see donor contact info for eligible consenting donors; everyone
    else sees masked data.
    """
    blood_request = get_object_or_404(
        BloodRequest.objects.select_related("receiver__user"),
        pk=request_id,
    )

    # Privacy gate: donor must not see this for arbitrary requests.
    u = request.user
    is_admin = u.is_superuser or u.is_staff or u.role == "admin"
    if u.role == "donor":
        return Response({"detail": "Not allowed."},
                        status=status.HTTP_403_FORBIDDEN)
    if u.role == "receiver" and blood_request.receiver.user_id != u.id and not is_admin:
        return Response({"detail": "Not allowed."},
                        status=status.HTTP_403_FORBIDDEN)

    # Run the engine — idempotent: refreshes existing matches.
    payload = run_match_for_request(blood_request, persist=True)
    can_view = _can_view_contacts(request, blood_request)
    if not can_view and settings.EXPOSE_DONOR_CONTACT_REQUIRES_CONSENT:
        payload = _filter_results(payload, hide_contact=True)
    return Response(payload)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def match_refresh(request, request_id: int):
    """Force a fresh run of the matching engine for a request."""
    blood_request = get_object_or_404(BloodRequest, pk=request_id)
    u = request.user
    is_admin = u.is_superuser or u.is_staff or u.role == "admin"
    if not (is_admin or blood_request.receiver.user_id == u.id):
        return Response({"detail": "Not allowed."},
                        status=status.HTTP_403_FORBIDDEN)
    payload = run_match_for_request(blood_request, persist=True)
    can_view = _can_view_contacts(request, blood_request)
    if not can_view and settings.EXPOSE_DONOR_CONTACT_REQUIRES_CONSENT:
        payload = _filter_results(payload, hide_contact=True)
    return Response(payload)
