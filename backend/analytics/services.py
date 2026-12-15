from __future__ import annotations

from django.utils import timezone

from accounts.models import User
from analytics.models import AdminActivityLog


def log_admin_action(*, actor: User, action: str, target_user=None,
                     related_request=None, detail: str = "") -> AdminActivityLog:
    return AdminActivityLog.objects.create(
        actor=actor, action=action,
        target_user=target_user,
        related_request=related_request,
        detail=detail,
    )


def avg_donor_response_hours() -> float | None:
    from blood_requests.models import DonorResponse
    rows = (DonorResponse.objects
            .exclude(responded_at__isnull=True)
            .exclude(created_at__isnull=True))
    total = 0.0
    n = 0
    for r in rows:
        delta = r.responded_at - r.created_at
        hours = delta.total_seconds() / 3600.0
        if hours >= 0:
            total += hours
            n += 1
    if n == 0:
        return None
    return round(total / n, 2)
