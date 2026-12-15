"""Custom user model for BloodLink.

Single model with a ``role`` discriminator. Donor-specific fields live on
``donors.DonorProfile`` and receiver-specific fields on
``receivers.ReceiverProfile``.
"""
from __future__ import annotations

from django.contrib.auth.models import (
    AbstractUser,
    BaseUserManager,
)
from django.db import models

from .roles import Role


class UserManager(BaseUserManager):
    """Manager that supports creation by email instead of username."""

    use_in_migrations = True

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("Users must have an email address")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        extra.setdefault("role", Role.RECEIVER)
        return self._create(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("role", Role.ADMIN)
        if extra.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create(email, password, **extra)


class User(AbstractUser):
    """User identified by email and role."""

    username = None
    email = models.EmailField(unique=True, db_index=True)
    phone = models.CharField(max_length=20, blank=True)
    full_name = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=10, choices=Role.CHOICES, default=Role.RECEIVER)
    is_active = models.BooleanField(default=True)
    is_suspended = models.BooleanField(
        default=False,
        help_text="Marked by an admin to suspend a donor/receiver account.",
    )

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    class Meta:
        ordering = ["id"]

    def __str__(self) -> str:
        return f"{self.email} ({self.role})"

    @property
    def is_donor(self) -> bool:
        return self.role == Role.DONOR

    @property
    def is_receiver(self) -> bool:
        return self.role == Role.RECEIVER

    @property
    def is_admin_role(self) -> bool:
        return self.role == Role.ADMIN or self.is_superuser or self.is_staff


class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
    token = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def is_expired(self) -> bool:
        from datetime import timedelta
        from django.utils import timezone
        return timezone.now() - self.created_at > timedelta(hours=1)
