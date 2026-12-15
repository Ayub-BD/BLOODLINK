"""Blood group + location constants shared across the platform."""
from __future__ import annotations

# ---------------------------------------------------------------------------
# Blood groups
# ---------------------------------------------------------------------------
BLOOD_GROUPS = (
    ("A+", "A+"),
    ("A-", "A-"),
    ("B+", "B+"),
    ("B-", "B-"),
    ("AB+", "AB+"),
    ("AB-", "AB-"),
    ("O+", "O+"),
    ("O-", "O-"),
)

BLOOD_GROUP_SET = {bg for bg, _ in BLOOD_GROUPS}

# ---------------------------------------------------------------------------
# Blood compatibility matrix (as specified in the master prompt).
# Key   = required blood group.
# Value = list of donor blood groups that can donate to it.
# ---------------------------------------------------------------------------
BLOOD_COMPATIBILITY: dict[str, list[str]] = {
    "A+":  ["A+", "A-", "O+", "O-"],
    "A-":  ["A-", "O-"],
    "B+":  ["B+", "B-", "O+", "O-"],
    "B-":  ["B-", "O-"],
    "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    "AB-": ["AB-", "A-", "B-", "O-"],
    "O+":  ["O+", "O-"],
    "O-":  ["O-"],
}


def compatible_donor_groups(required_group: str) -> list[str]:
    """Return all donor blood groups compatible with the required group."""
    if required_group not in BLOOD_COMPATIBILITY:
        raise ValueError(f"Unknown required blood group: {required_group!r}")
    return list(BLOOD_COMPATIBILITY[required_group])


def is_exact_match(donor_group: str, required_group: str) -> bool:
    return donor_group == required_group


def is_compatible_donor(donor_group: str, required_group: str) -> bool:
    return donor_group in BLOOD_COMPATIBILITY.get(required_group, [])
