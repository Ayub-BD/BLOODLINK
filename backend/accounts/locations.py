"""Geographic reference data for Bangladesh used by the matching engine.

Location matching rule (documented):
  * Same district            → "same location"     (+30 points)
  * Same division, different district → "nearby"   (+20 points)
  * Otherwise                → "distant"            (0 points)

This keeps the prototype deterministic and avoids random assignment.
The matching engine reads this mapping; admins can extend it.
"""
from __future__ import annotations

# Division → list of districts
DIVISIONS: dict[str, list[str]] = {
    "Dhaka": [
        "Dhaka", "Gazipur", "Narayanganj", "Manikganj", "Munshiganj",
        "Narsingdi", "Tangail", "Kishoreganj", "Faridpur", "Rajbari",
        "Madaripur", "Gopalganj",
    ],
    "Chattogram": [
        "Chattogram", "Cox's Bazar", "Comilla", "Brahmanbaria", "Chandpur",
        "Noakhali", "Feni", "Khagrachhari", "Rangamati", "Bandarban",
    ],
    "Rajshahi": [
        "Rajshahi", "Bogura", "Pabna", "Natore", "Nawabganj", "Joypurhat",
        "Naogaon", "Sirajganj", "Dinajpur", "Thakurgaon", "Panchagarh",
    ],
    "Khulna": [
        "Khulna", "Jessore", "Satkhira", "Bagerhat", "Magura", "Jhenaidah",
        "Chuadanga", "Kushtia", "Meherpur", "Narail",
    ],
    "Barishal": [
        "Barishal", "Patuakhali", "Pirojpur", "Barguna", "Jhalokati",
        "Bhola", "Pirojpur",
    ],
    "Sylhet": [
        "Sylhet", "Moulvibazar", "Habiganj", "Sunamganj",
    ],
    "Rangpur": [
        "Rangpur", "Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat",
        "Nilphamari", "Panchagarh", "Thakurgaon",
    ],
    "Mymensingh": [
        "Mymensingh", "Netrokona", "Jamalpur", "Sherpur",
    ],
}

DIVISION_CHOICES = tuple((d, d) for d in DIVISIONS.keys())


def districts_for(division: str) -> list[str]:
    return list(DIVISIONS.get(division, []))


def district_choices(division: str | None = None) -> tuple[tuple[str, str], ...]:
    if division:
        return tuple((d, d) for d in DIVISIONS.get(division, []))
    out: list[tuple[str, str]] = []
    for div, dlist in DIVISIONS.items():
        for d in dlist:
            out.append((d, f"{d} ({div})"))
    return tuple(out)


def division_of(district: str) -> str | None:
    for div, dlist in DIVISIONS.items():
        if district in dlist:
            return div
    return None


def location_relation(donor_division: str, donor_district: str,
                      req_division: str, req_district: str) -> str:
    """Return ``"same"``, ``"nearby"`` or ``"distant"``."""
    if donor_district and donor_district == req_district:
        return "same"
    if donor_division and donor_division == req_division:
        return "nearby"
    return "distant"
