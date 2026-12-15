"""Run the matching engine automatically when a request is created or
updated in a way that affects matching (blood group / location)."""
from __future__ import annotations

from django.db.models.signals import post_save
from django.dispatch import receiver

from blood_requests.models import BloodRequest
from matching.engine import run_match_for_request


@receiver(post_save, sender=BloodRequest, weak=False)
def _run_matching_on_create(sender, instance: BloodRequest, created: bool, **kwargs):
    # Only run automatically for newly created or still-pending requests.
    if instance.status != "pending":
        return
    try:
        run_match_for_request(instance, persist=True)
    except Exception:
        # Engine failures must never block request creation.
        pass
