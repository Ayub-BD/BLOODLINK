from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models

from accounts.blood_data import BLOOD_GROUPS
from accounts.locations import DIVISION_CHOICES
from donors.models import DonorProfile
from receivers.models import ReceiverProfile


class EmergencyLevel(models.TextChoices):
    NORMAL = "normal", "Normal"
    URGENT = "urgent", "Urgent"
    CRITICAL = "critical", "Critical"


# Used for both display and ordering: higher index = higher priority.
EMERGENCY_ORDER = {
    EmergencyLevel.NORMAL: 0,
    EmergencyLevel.URGENT: 1,
    EmergencyLevel.CRITICAL: 2,
}


class RequestStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    FULFILLED = "fulfilled", "Fulfilled"
    CANCELLED = "cancelled", "Cancelled"


class BloodRequest(models.Model):
    request_id = models.CharField(max_length=14, unique=True, db_index=True, editable=False)
    receiver = models.ForeignKey(
        ReceiverProfile, on_delete=models.CASCADE, related_name="requests"
    )
    patient_name = models.CharField(max_length=150)
    required_blood_group = models.CharField(max_length=5, choices=BLOOD_GROUPS, db_index=True)
    hospital_name = models.CharField(max_length=200)
    hospital_location = models.CharField(max_length=255)
    division = models.CharField(max_length=50, choices=DIVISION_CHOICES, db_index=True)
    district = models.CharField(max_length=50, db_index=True)
    city = models.CharField(max_length=80, blank=True)
    required_quantity = models.PositiveIntegerField(default=1)
    emergency_level = models.CharField(
        max_length=10, choices=EmergencyLevel.choices, default=EmergencyLevel.NORMAL
    )
    additional_instructions = models.TextField(blank=True)
    required_date = models.DateField()
    patient_contact_number = models.CharField(max_length=20)
    status = models.CharField(
        max_length=10, choices=RequestStatus.choices, default=RequestStatus.PENDING
    )
    is_demo = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    status_changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name="status_changes",
    )
    status_changed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "emergency_level"]),
            models.Index(fields=["required_blood_group", "division", "district"]),
        ]

    def __str__(self) -> str:
        return f"{self.request_id} — {self.patient_name} ({self.required_blood_group})"

    def save(self, *args, **kwargs):
        if not self.request_id:
            self.request_id = self._generate_request_id()
        super().save(*args, **kwargs)

    @staticmethod
    def _generate_request_id() -> str:
        # BL-YYYYMMDD-XXXX (4 random chars from uuid4)
        from datetime import date
        return f"BL-{date.today().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

    def mark_status(self, new_status, *, by_user):
        """Single guarded transition method. Prevents double fulfilment."""
        if self.status == RequestStatus.FULFILLED and new_status == RequestStatus.FULFILLED:
            raise ValueError("Request already fulfilled.")
        if self.status == RequestStatus.CANCELLED and new_status != RequestStatus.CANCELLED:
            raise ValueError("Cancelled request cannot be reopened.")
        from django.utils import timezone
        self.status = new_status
        self.status_changed_by = by_user
        self.status_changed_at = timezone.now()
        self.save(update_fields=["status", "status_changed_by",
                                 "status_changed_at", "updated_at"])


class DonorMatch(models.Model):
    """A candidate donor returned by the matching engine for a request.

    A match is created when the engine runs and is unique per (request, donor).
    """
    request = models.ForeignKey(
        BloodRequest, on_delete=models.CASCADE, related_name="matches"
    )
    donor = models.ForeignKey(
        DonorProfile, on_delete=models.CASCADE, related_name="matches"
    )
    suitability_score = models.PositiveIntegerField(default=0)
    score_breakdown = models.JSONField(default=dict, blank=True)
    location_relation = models.CharField(max_length=10, default="distant")
    is_excluded = models.BooleanField(default=False)
    exclusion_reason = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("request", "donor")]
        ordering = ["-suitability_score", "donor__created_at"]
        indexes = [
            models.Index(fields=["request", "-suitability_score"]),
            models.Index(fields=["is_excluded"]),
        ]

    def __str__(self) -> str:
        return f"{self.request.request_id} → {self.donor} ({self.suitability_score})"


class DonorResponse(models.Model):
    class ResponseStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        REJECTED = "rejected", "Rejected"
        COMPLETED = "completed", "Completed"

    match = models.OneToOneField(
        DonorMatch, on_delete=models.CASCADE, related_name="response"
    )
    donor = models.ForeignKey(
        DonorProfile, on_delete=models.CASCADE, related_name="responses"
    )
    request = models.ForeignKey(
        BloodRequest, on_delete=models.CASCADE, related_name="responses"
    )
    status = models.CharField(
        max_length=10, choices=ResponseStatus.choices, default=ResponseStatus.PENDING
    )
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.donor} → {self.request.request_id} : {self.status}"


class DonationHistory(models.Model):
    donor = models.ForeignKey(
        DonorProfile, on_delete=models.CASCADE, related_name="donations"
    )
    request = models.ForeignKey(
        BloodRequest, on_delete=models.CASCADE, related_name="donations"
    )
    donated_at = models.DateTimeField(auto_now_add=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
    )

    class Meta:
        unique_together = [("donor", "request")]
        ordering = ["-donated_at"]

    def __str__(self) -> str:
        return f"{self.donor} donated for {self.request.request_id}"
