from __future__ import annotations

from django.conf import settings
from django.db import models


class Notification(models.Model):
    KINDS = (
        ("critical_request", "Critical request"),
        ("donor_response", "Donor response"),
        ("request_accepted", "Request accepted"),
        ("request_rejected", "Request rejected"),
        ("request_fulfilled", "Request fulfilled"),
        ("request_cancelled", "Request cancelled"),
        ("admin_follow_up", "Admin follow-up"),
        ("system", "System"),
    )

    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE, related_name="notifications",
    )
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    kind = models.CharField(max_length=30, choices=KINDS, default="system")
    is_read = models.BooleanField(default=False, db_index=True)
    related_request = models.ForeignKey(
        "blood_requests.BloodRequest",
        on_delete=models.SET_NULL, null=True, blank=True,
        related_name="notifications",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["receiver", "is_read"]),
        ]

    def __str__(self) -> str:
        return f"{self.title} → {self.receiver.email}"
