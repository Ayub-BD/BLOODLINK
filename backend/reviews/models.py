from __future__ import annotations

from django.conf import settings
from django.db import models

from blood_requests.models import BloodRequest
from donors.models import DonorProfile


class Review(models.Model):
    donor = models.ForeignKey(
        DonorProfile, on_delete=models.CASCADE, related_name="reviews"
    )
    request = models.ForeignKey(
        BloodRequest, on_delete=models.CASCADE, related_name="reviews"
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, null=True,
        related_name="reviews_given",
    )
    rating = models.PositiveSmallIntegerField()  # 1-5
    feedback = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Prevent duplicate ratings for the same fulfilled request.
        unique_together = [("donor", "request")]
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.donor} ★{self.rating} for {self.request.request_id}"
