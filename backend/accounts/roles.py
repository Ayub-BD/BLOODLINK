"""Role constants used across the platform."""
from __future__ import annotations

class Role:
    DONOR = "donor"
    RECEIVER = "receiver"
    ADMIN = "admin"

    CHOICES = (
        (DONOR, "Donor"),
        (RECEIVER, "Receiver"),
        (ADMIN, "Admin"),
    )

    ALL = (DONOR, RECEIVER, ADMIN)
