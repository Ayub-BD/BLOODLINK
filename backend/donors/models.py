from __future__ import annotations

from django.conf import settings
from django.db import models

from accounts.blood_data import BLOOD_GROUPS
from accounts.locations import DIVISION_CHOICES, district_choices


class DonorProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="donor_profile",
    )
    blood_group = models.CharField(max_length=5, choices=BLOOD_GROUPS, db_index=True)
    division = models.CharField(max_length=50, choices=DIVISION_CHOICES, db_index=True)
    district = models.CharField(max_length=50, db_index=True)
    city = models.CharField(max_length=80, blank=True)
    address = models.CharField(max_length=255, blank=True)
    last_donation_date = models.DateField(null=True, blank=True)
    available = models.BooleanField(default=True, db_index=True)
    consent_contact_sharing = models.BooleanField(default=False)
    profile_picture = models.ImageField(upload_to="donor_pics/", null=True, blank=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["blood_group", "available"]),
            models.Index(fields=["division", "district"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.full_name or self.user.email} ({self.blood_group})"

    def days_since_last_donation(self, *, as_of=None) -> int | None:
        from datetime import date
        if not self.last_donation_date:
            return None
        ref = as_of or date.today()
        return (ref - self.last_donation_date).days

    def donation_interval_completed(self, *, as_of=None, interval_days=None) -> bool:
        interval = interval_days if interval_days is not None else settings.DONATION_INTERVAL_DAYS
        days = self.days_since_last_donation(as_of=as_of)
        return True if days is None else days >= interval

    def update_rating(self) -> None:
        from reviews.models import Review
        rows = Review.objects.filter(donor=self).aggregate(
            avg=models.Avg("rating"), count=models.Count("id"),
        )
        self.rating_avg = round(rows["avg"] or 0, 2)
        self.rating_count = rows["count"] or 0
        self.save(update_fields=["rating_avg", "rating_count", "updated_at"])
