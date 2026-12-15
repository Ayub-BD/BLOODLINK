"""BLOODLINK smart matching engine.

Implements, exactly as specified by the master prompt:

A. Blood compatibility     — centralized table in ``accounts.blood_data``.
B. Donor eligibility filter — exclude unavailable, interval-incomplete,
   incomplete records, duplicates.
C. Smart ranking           — weighted suitability score, deterministic tie
   breaker by registration date.
D. Matching API            — ``GET /api/matching/{request_id}/``.

Scoring table (applied only to eligible donors):

  Exact blood group match                +40
  Compatible but not exact               +25
  Same location (same district)          +30
  Nearby location (same division)        +20
  Available donor                        +20
  Donation interval completed            +10

Tie-breaker: equal scores → earlier ``DonorProfile.created_at`` first.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from typing import Iterable

from django.conf import settings
from django.utils import timezone

from accounts.blood_data import (
    BLOOD_GROUP_SET,
    compatible_donor_groups,
    is_compatible_donor,
    is_exact_match,
)
from accounts.locations import location_relation
from blood_requests.models import BloodRequest, DonorMatch, EmergencyLevel
from donors.models import DonorProfile


# ---------------------------------------------------------------------------
# Score weights — single source of truth, configurable from settings if needed.
# ---------------------------------------------------------------------------
SCORE = {
    "exact_blood_group": 40,
    "compatible_not_exact": 25,
    "same_location": 30,
    "nearby_location": 20,
    "available": 20,
    "interval_completed": 10,
}


@dataclass
class ScoredDonor:
    donor: DonorProfile
    score: int = 0
    breakdown: dict = field(default_factory=dict)
    location_relation: str = "distant"
    excluded: bool = False
    exclusion_reason: str = ""

    def add(self, key: str, points: int) -> None:
        self.breakdown[key] = points
        self.score += points


# ---------------------------------------------------------------------------
# A. Blood compatibility
# ---------------------------------------------------------------------------
def donor_compatible_with(donor_group: str, required_group: str) -> bool:
    """True when ``donor_group`` can donate to ``required_group``."""
    if required_group not in BLOOD_GROUP_SET:
        return False
    return is_compatible_donor(donor_group, required_group)


def exact_or_compatible(donor_group: str, required_group: str) -> str:
    """Return ``"exact"``, ``"compatible"`` or ``"none"``."""
    if donor_group == required_group:
        return "exact"
    if is_compatible_donor(donor_group, required_group):
        return "compatible"
    return "none"


# ---------------------------------------------------------------------------
# B. Eligibility filtering
# ---------------------------------------------------------------------------
def is_eligible(donor: DonorProfile, *, as_of: date | None = None,
                interval_days: int | None = None) -> tuple[bool, str]:
    """Return ``(eligible, reason)``.

    Excludes:
      1. Unavailable donors.
      2. Donors within the configured 120-day donation interval.
      3. Donors with missing required information (blood group/division/district).
      4. Duplicate donor records (handled at the DB layer via unique user).
    """
    if not donor.available:
        return False, "donor marked unavailable"
    if not donor.blood_group or donor.blood_group not in BLOOD_GROUP_SET:
        return False, "missing/invalid blood group"
    if not donor.division or not donor.district:
        return False, "missing location information"
    interval = interval_days if interval_days is not None else settings.DONATION_INTERVAL_DAYS
    days = donor.days_since_last_donation(as_of=as_of)
    if days is not None and days < interval:
        return False, f"donation interval not complete ({days}/{interval} days)"
    return True, ""


# ---------------------------------------------------------------------------
# C. Smart ranking
# ---------------------------------------------------------------------------
def score_donor(donor: DonorProfile, request: BloodRequest,
                *, as_of: date | None = None,
                interval_days: int | None = None) -> ScoredDonor:
    """Score a single donor for a request. Honours eligibility — an
    ineligible donor returns a ``ScoredDonor`` with ``excluded=True`` and the
    reason populated but with score 0.
    """
    sd = ScoredDonor(donor=donor)
    eligible, reason = is_eligible(donor, as_of=as_of, interval_days=interval_days)
    if not eligible:
        sd.excluded = True
        sd.exclusion_reason = reason
        return sd

    rel = location_relation(
        donor_division=donor.division,
        donor_district=donor.district,
        req_division=request.division,
        req_district=request.district,
    )
    sd.location_relation = rel
    if rel == "same":
        sd.add("same_location", SCORE["same_location"])
    elif rel == "nearby":
        sd.add("nearby_location", SCORE["nearby_location"])

    match_kind = exact_or_compatible(donor.blood_group, request.required_blood_group)
    if match_kind == "exact":
        sd.add("exact_blood_group", SCORE["exact_blood_group"])
    elif match_kind == "compatible":
        sd.add("compatible_not_exact", SCORE["compatible_not_exact"])

    if donor.available:
        sd.add("available", SCORE["available"])

    if donor.donation_interval_completed(as_of=as_of, interval_days=interval_days):
        sd.add("interval_completed", SCORE["interval_completed"])

    return sd


def find_and_score_donors(request: BloodRequest, *,
                          as_of: date | None = None,
                          interval_days: int | None = None,
                          include_excluded: bool = True) -> list[ScoredDonor]:
    """Return all candidate donors compatible with the request, scored.

    Only donors whose blood group is in the compatibility matrix are
    considered candidates. They are then scored; ineligible ones are marked
    excluded with a reason.
    """
    as_of = as_of or date.today()
    candidate_groups = compatible_donor_groups(request.required_blood_group)
    candidates = (
        DonorProfile.objects
        .filter(blood_group__in=candidate_groups)
        .select_related("user")
        .order_by("created_at")
    )
    scored: list[ScoredDonor] = []
    for donor in candidates:
        sd = score_donor(donor, request, as_of=as_of, interval_days=interval_days)
        if sd.excluded and not include_excluded:
            continue
        scored.append(sd)
    # Eligible first by descending score, then by earlier created_at;
    # excluded donors go to the bottom.
    scored.sort(
        key=lambda s: (s.excluded, -s.score, s.donor.created_at)
    )
    return scored


def persist_matches(request: BloodRequest, scored: Iterable[ScoredDonor]) -> None:
    """Persist (or refresh) the ranked matches for a request in the DB.

    Existing matches are updated; new ones are created. This is idempotent.
    """
    existing = {(m.donor_id): m for m in DonorMatch.objects.filter(request=request)}
    seen: set[int] = set()
    for sd in scored:
        seen.add(sd.donor.id)
        m = existing.get(sd.donor.id)
        if m is None:
            DonorMatch.objects.create(
                request=request,
                donor=sd.donor,
                suitability_score=0 if sd.excluded else sd.score,
                score_breakdown=sd.breakdown,
                location_relation=sd.location_relation,
                is_excluded=sd.excluded,
                exclusion_reason=sd.exclusion_reason,
            )
        else:
            m.suitability_score = 0 if sd.excluded else sd.score
            m.score_breakdown = sd.breakdown
            m.location_relation = sd.location_relation
            m.is_excluded = sd.excluded
            m.exclusion_reason = sd.exclusion_reason
            m.save(update_fields=[
                "suitability_score", "score_breakdown",
                "location_relation", "is_excluded", "exclusion_reason",
            ])
    # Drop matches for donors no longer candidates (e.g. blood group changed)
    stale = set(existing.keys()) - seen
    if stale:
        DonorMatch.objects.filter(request=request, donor_id__in=stale).delete()


def run_match_for_request(request: BloodRequest, *,
                          persist: bool = True,
                          as_of: date | None = None,
                          interval_days: int | None = None) -> dict:
    """Run the full pipeline for a request and return a serialisable dict."""
    scored = find_and_score_donors(
        request, as_of=as_of, interval_days=interval_days, include_excluded=True,
    )
    if persist:
        persist_matches(request, scored)

    eligible = [s for s in scored if not s.excluded]
    excluded = [s for s in scored if s.excluded]

    # Notify donors about new CRITICAL requests (bonus feature)
    if request.emergency_level == EmergencyLevel.CRITICAL:
        from notifications.services import notify
        for sd in eligible:
            notify(
                receiver=sd.donor.user,
                title=f"CRITICAL request {request.request_id} needs {request.required_blood_group}",
                body=(f"Patient: {request.patient_name}. "
                      f"Hospital: {request.hospital_name}. "
                      f"Location: {request.division}/{request.district}"),
                kind="critical_request",
                related_request=request,
            )

    return {
        "request": {
            "request_id": request.request_id,
            "patient_name": request.patient_name,
            "required_blood_group": request.required_blood_group,
            "emergency_level": request.emergency_level,
            "hospital_name": request.hospital_name,
            "hospital_location": request.hospital_location,
            "division": request.division,
            "district": request.district,
            "required_date": request.required_date,
            "required_quantity": request.required_quantity,
        },
        "total_compatible_donors": len(scored),
        "eligible_donors_count": len(eligible),
        "excluded_donors_count": len(excluded),
        "ranked_donors": [_serialize_scored(s, hide_contact=False) for s in eligible],
        "excluded_donors": [
            {"donor_id": s.donor.id, "reason": s.exclusion_reason}
            for s in excluded
        ],
    }


def _serialize_scored(s: ScoredDonor, *, hide_contact: bool = True) -> dict:
    donor = s.donor
    user = donor.user
    base = {
        "donor_id": donor.id,
        "name": user.full_name or "Donor",
        "blood_group": donor.blood_group,
        "division": donor.division,
        "district": donor.district,
        "city": donor.city,
        "location_relation": s.location_relation,
        "available": donor.available,
        "suitability_score": s.score,
        "score_breakdown": s.breakdown,
        "rating_avg": float(donor.rating_avg),
        "rating_count": donor.rating_count,
        "consent_contact_sharing": donor.consent_contact_sharing,
        "days_since_last_donation": donor.days_since_last_donation(),
        "eligible": not s.excluded,
    }
    # Contact info is exposed ONLY to authenticated receivers viewing an
    # authorized match list. The view layer is responsible for gating this.
    if not hide_contact and donor.consent_contact_sharing:
        base["contact"] = {
            "email": user.email,
            "phone": user.phone,
        }
    return base
