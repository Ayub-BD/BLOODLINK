"""Tests for donor eligibility filtering and the smart ranking algorithm."""
from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase

from accounts.blood_data import BLOOD_GROUP_SET
from accounts.models import User
from accounts.roles import Role
from blood_requests.models import BloodRequest, EmergencyLevel
from donors.models import DonorProfile
from matching.engine import (
    SCORE,
    find_and_score_donors,
    is_eligible,
    run_match_for_request,
    score_donor,
)


def _make_donor(*, name, email, bg, div, dst, days_ago=None, available=True):
    u = User.objects.create_user(
        email=email, password="x" * 12, full_name=name,
        phone="+8801" + email[-10:-1], role=Role.DONOR,
    )
    last = date.today() - timedelta(days=days_ago) if days_ago else None
    return DonorProfile.objects.create(
        user=u, blood_group=bg, division=div, district=dst,
        city="Test", last_donation_date=last, available=available,
        consent_contact_sharing=True,
    )


def _make_request(*, bg="A+", div="Dhaka", dst="Dhaka", emerg=EmergencyLevel.NORMAL):
    u = User.objects.create_user(
        email=f"rec_{bg}_{dst}@x.com", password="x" * 12,
        full_name="Receiver", role=Role.RECEIVER, phone="+8801900000000",
    )
    from receivers.models import ReceiverProfile
    rp = ReceiverProfile.objects.create(user=u)
    return BloodRequest.objects.create(
        receiver=rp, patient_name="Patient", required_blood_group=bg,
        hospital_name="Hospital", hospital_location="Road",
        division=div, district=dst, required_quantity=1,
        emergency_level=emerg, required_date=date.today() + timedelta(days=3),
        patient_contact_number="+8801900000000",
    )


class EligibilityTests(TestCase):
    def test_unavailable_excluded(self):
        d = _make_donor(name="X", email="x@x.com", bg="A+", div="Dhaka", dst="Dhaka",
                        available=False)
        ok, reason = is_eligible(d)
        self.assertFalse(ok)
        self.assertIn("unavailable", reason)

    def test_interval_incomplete_excluded(self):
        d = _make_donor(name="Y", email="y@x.com", bg="A+", div="Dhaka", dst="Dhaka",
                        days_ago=30)
        ok, reason = is_eligible(d)
        self.assertFalse(ok)
        self.assertIn("interval", reason)

    def test_interval_complete_passes(self):
        d = _make_donor(name="Z", email="z@x.com", bg="A+", div="Dhaka", dst="Dhaka",
                        days_ago=200)
        ok, reason = is_eligible(d)
        self.assertTrue(ok)

    def test_never_donated_passes(self):
        d = _make_donor(name="N", email="n@x.com", bg="A+", div="Dhaka", dst="Dhaka")
        ok, _ = is_eligible(d)
        self.assertTrue(ok)


class RankingScoreTests(TestCase):
    def setUp(self):
        # An A+ receiver request in Dhaka/Dhaka.
        self.req = _make_request(bg="A+", div="Dhaka", dst="Dhaka")

    def test_exact_match_plus_same_location_max_score(self):
        # exact A+, same district, available, never donated (interval ok).
        d = _make_donor(name="best", email="best@x.com", bg="A+", div="Dhaka", dst="Dhaka")
        sd = score_donor(d, self.req)
        expected = (
            SCORE["exact_blood_group"] + SCORE["same_location"]
            + SCORE["available"] + SCORE["interval_completed"]
        )
        self.assertEqual(sd.score, expected)
        self.assertFalse(sd.excluded)

    def test_compatible_not_exact_gets_25_not_40(self):
        # A- donor for A+ request, same location, available, never donated.
        d = _make_donor(name="comp", email="comp@x.com", bg="A-", div="Dhaka", dst="Dhaka")
        sd = score_donor(d, self.req)
        self.assertEqual(sd.breakdown["exact_blood_group"] if "exact_blood_group" in sd.breakdown else 0, 0)
        self.assertEqual(sd.breakdown.get("compatible_not_exact"), 25)

    def test_nearby_location_gets_20(self):
        # Same division, different district.
        d = _make_donor(name="near", email="near@x.com", bg="A+", div="Dhaka", dst="Gazipur")
        sd = score_donor(d, self.req)
        self.assertEqual(sd.location_relation, "nearby")
        self.assertEqual(sd.breakdown.get("nearby_location"), 20)
        self.assertNotIn("same_location", sd.breakdown)

    def test_distant_location_gets_zero_location_points(self):
        d = _make_donor(name="far", email="far@x.com", bg="A+", div="Khulna", dst="Khulna")
        sd = score_donor(d, self.req)
        self.assertEqual(sd.location_relation, "distant")
        self.assertNotIn("same_location", sd.breakdown)
        self.assertNotIn("nearby_location", sd.breakdown)

    def test_incompatible_donor_not_in_candidates(self):
        # B+ donor cannot donate to A+ — should not appear in candidate list at all.
        _make_donor(name="incompat", email="incompat@x.com", bg="B+", div="Dhaka", dst="Dhaka")
        scored = find_and_score_donors(self.req)
        donor_groups = {s.donor.blood_group for s in scored}
        self.assertNotIn("B+", donor_groups)


class RankingOrderTests(TestCase):
    def setUp(self):
        self.req = _make_request(bg="A+", div="Dhaka", dst="Dhaka")
        # Three A+ donors, all eligible but with different scores:
        # - best:   same district (+30), exact (+40), available (+20), interval (+10) = 100
        # - medium: nearby (+20), exact (+40), available (+20), interval (+10) = 90
        # - low:    distant (0),  exact (+40), available (+20), interval (+10) = 70
        self.best = _make_donor(name="best", email="best@x.com", bg="A+",
                                div="Dhaka", dst="Dhaka")
        self.medium = _make_donor(name="medium", email="medium@x.com", bg="A+",
                                  div="Dhaka", dst="Gazipur")
        self.low = _make_donor(name="low", email="low@x.com", bg="A+",
                               div="Khulna", dst="Khulna")

    def test_ranked_by_highest_score_first(self):
        scored = find_and_score_donors(self.req)
        # exclude the in-eligibility filter — we want all eligible only
        scored_eligible = [s for s in scored if not s.excluded]
        self.assertEqual(scored_eligible[0].donor, self.best)
        self.assertEqual(scored_eligible[1].donor, self.medium)
        self.assertEqual(scored_eligible[2].donor, self.low)
        self.assertGreaterEqual(scored_eligible[0].score, scored_eligible[1].score)
        self.assertGreaterEqual(scored_eligible[1].score, scored_eligible[2].score)

    def test_equal_scores_break_tie_by_earlier_registration(self):
        # Two identical donors but registered at different times.
        d1 = _make_donor(name="d1", email="d1@x.com", bg="A+", div="Dhaka", dst="Dhaka")
        d2 = _make_donor(name="d2", email="d2@x.com", bg="A+", div="Dhaka", dst="Dhaka")
        # Force d2 created_at to be later (it already is, since created later).
        scored = find_and_score_donors(self.req)
        eligible = [s for s in scored if not s.excluded]
        # find d1 and d2
        s_d1 = next(s for s in eligible if s.donor == d1)
        s_d2 = next(s for s in eligible if s.donor == d2)
        self.assertEqual(s_d1.score, s_d2.score)
        # d1 should rank before d2
        self.assertLess(eligible.index(s_d1), eligible.index(s_d2))


class MatchingApiOutputTests(TestCase):
    def test_run_match_returns_expected_payload(self):
        req = _make_request(bg="A+", div="Dhaka", dst="Dhaka")
        _make_donor(name="best", email="best@x.com", bg="A+",
                    div="Dhaka", dst="Dhaka")
        _make_donor(name="unavail", email="unavail@x.com", bg="A+",
                    div="Dhaka", dst="Dhaka", available=False)
        _make_donor(name="incompat", email="incompat@x.com", bg="B+",
                    div="Dhaka", dst="Dhaka")
        result = run_match_for_request(req, persist=True)
        self.assertEqual(result["total_compatible_donors"], 2)  # A+ donors only
        self.assertEqual(result["eligible_donors_count"], 1)
        self.assertEqual(result["excluded_donors_count"], 1)
        self.assertEqual(result["ranked_donors"][0]["blood_group"], "A+")

    def test_matches_persisted(self):
        from blood_requests.models import DonorMatch
        req = _make_request(bg="A+", div="Dhaka", dst="Dhaka")
        _make_donor(name="best", email="best@x.com", bg="A+",
                    div="Dhaka", dst="Dhaka")
        run_match_for_request(req, persist=True)
        self.assertEqual(DonorMatch.objects.filter(request=req).count(), 1)
