from __future__ import annotations

from django.conf import settings
from django.db import models


class AdminActivityLog(models.Model):
    ACTIONS = (
        ("admin_login", "Admin login"),
        ("request_status_change", "Request status change"),
        ("donor_account_change", "Donor account change"),
        ("receiver_account_change", "Receiver account change"),
        ("admin_follow_up", "Admin follow-up"),
        ("other", "Other"),
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, null=True,
        related_name="admin_actions",
    )
    action = models.CharField(max_length=40, choices=ACTIONS)
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, null=True, blank=True,
        related_name="admin_actions_as_target",
    )
    related_request = models.ForeignKey(
        "blood_requests.BloodRequest",
        on_delete=models.SET_NULL, null=True, blank=True,
        related_name="admin_logs",
    )
    detail = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.actor} — {self.action} @ {self.created_at:%Y-%m-%d %H:%M}"


class AdminFollowUp(models.Model):
    log = models.OneToOneField(
        AdminActivityLog, on_delete=models.CASCADE, related_name="follow_up"
    )
    channel = models.CharField(max_length=20, choices=(("call", "Call"), ("email", "Email"), ("sms", "SMS")))
    outcome = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
