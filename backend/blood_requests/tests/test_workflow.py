"""Tests for request workflow: emergency priority, status transitions,
duplicate-fulfilment prevention, privacy."""
from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from accounts.roles import Role
from blood_requests.models import (
    BloodRequest,
    DonationHistory,
    DonorMatch,
    DonorResponse,
    EmergencyLevel,
    RequestStatus,
)
from donors.models import DonorProfile
from receivers.models import ReceiverProfile


def _user(email, role, phone="+8801" + "0" * 8, password="testpassword123"):
    return User.objects.create_user(
        email=email, password=password, role=role, phone=phone,
        full_name=email.split("@")[0].title(),
    )


class EmergencyPriorityTests(TestCase):
    def setUp(self):
        self.rp_user = _user("rp@x.com", Role.RECEIVER)
        self.rp = ReceiverProfile.objects.create(user=self.rp_user)

    def _make(self, emerg):
        return BloodRequest.objects.create(
            receiver=self.rp, patient_name="P", required_blood_group="A+",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=emerg,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000000",
        )

    def test_priority_order_critical_before_urgent_before_normal(self):
        n = self._make(EmergencyLevel.NORMAL)
        u = self._make(EmergencyLevel.URGENT)
        c = self._make(EmergencyLevel.CRITICAL)
        # Use admin list ordering
        ordered = list(
            BloodRequest.objects.filter(status="pending")
            .extra(select={"priority": "CASE WHEN emergency_level='critical' THEN 2 "
                                       "WHEN emergency_level='urgent' THEN 1 ELSE 0 END"})
            .order_by("-priority", "created_at")
        )
        self.assertEqual(ordered[0], c)
        self.assertEqual(ordered[1], u)
        self.assertEqual(ordered[2], n)

    def test_equal_priority_older_first(self):
        a = self._make(EmergencyLevel.NORMAL)
        b = self._make(EmergencyLevel.NORMAL)
        ordered = list(
            BloodRequest.objects.filter(status="pending", emergency_level="normal")
            .order_by("created_at")
        )
        self.assertEqual(ordered[0], a)


class StatusTransitionTests(TestCase):
    def setUp(self):
        self.rp_user = _user("rp@x.com", Role.RECEIVER)
        self.rp = ReceiverProfile.objects.create(user=self.rp_user)
        self.admin = User.objects.create_superuser(
            email="adm@x.com", password="adminpassword123",
            full_name="Admin", phone="+8801111111111",
        )
        self.req = BloodRequest.objects.create(
            receiver=self.rp, patient_name="P", required_blood_group="A+",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=EmergencyLevel.NORMAL,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000000",
        )

    def test_pending_to_fulfilled(self):
        self.req.mark_status(RequestStatus.FULFILLED, by_user=self.admin)
        self.assertEqual(self.req.status, RequestStatus.FULFILLED)
        self.assertEqual(self.req.status_changed_by, self.admin)

    def test_double_fulfilment_prevented(self):
        self.req.mark_status(RequestStatus.FULFILLED, by_user=self.admin)
        with self.assertRaises(ValueError):
            self.req.mark_status(RequestStatus.FULFILLED, by_user=self.admin)

    def test_cancelled_cannot_be_reopened(self):
        self.req.mark_status(RequestStatus.CANCELLED, by_user=self.admin)
        with self.assertRaises(ValueError):
            self.req.mark_status(RequestStatus.FULFILLED, by_user=self.admin)


class PrivacyTests(TestCase):
    def setUp(self):
        self.rp_user = _user("rp@x.com", Role.RECEIVER)
        self.rp = ReceiverProfile.objects.create(user=self.rp_user)
        self.donor_user = _user("donor@x.com", Role.DONOR, phone="+8801711111111")
        self.donor = DonorProfile.objects.create(
            user=self.donor_user, blood_group="A+", division="Dhaka",
            district="Dhaka", city="Mohakhali", available=True,
            consent_contact_sharing=True,
        )
        self.req = BloodRequest.objects.create(
            receiver=self.rp, patient_name="P", required_blood_group="A+",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=EmergencyLevel.NORMAL,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000000",
        )

    def test_unauthenticated_donor_cannot_view_matches(self):
        c = APIClient()
        c.force_authenticate(user=self.donor_user)
        r = c.get(f"/api/matching/{self.req.id}/")
        self.assertEqual(r.status_code, 403)

    def test_unrelated_receiver_cannot_view_matches(self):
        other = _user("other@x.com", Role.RECEIVER, phone="+8801999999999")
        ReceiverProfile.objects.create(user=other)
        c = APIClient()
        c.force_authenticate(user=other)
        r = c.get(f"/api/matching/{self.req.id}/")
        self.assertEqual(r.status_code, 403)

    def test_owner_receiver_can_view_matches(self):
        c = APIClient()
        c.force_authenticate(user=self.rp_user)
        r = c.get(f"/api/matching/{self.req.id}/")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertTrue(any("contact" in d for d in body["ranked_donors"]))

    def test_contact_masked_when_consent_missing(self):
        u2 = _user("donor2@x.com", Role.DONOR, phone="+8801722222222")
        d2 = DonorProfile.objects.create(
            user=u2, blood_group="A+", division="Dhaka",
            district="Dhaka", city="Mohakhali", available=True,
            consent_contact_sharing=False,
        )
        c = APIClient()
        c.force_authenticate(user=self.rp_user)
        r = c.get(f"/api/matching/{self.req.id}/")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        donor2_entry = next((d for d in body["ranked_donors"] if d["donor_id"] == d2.id), None)
        self.assertIsNotNone(donor2_entry)
        self.assertNotIn("contact", donor2_entry)


class DonorResponseTests(TestCase):
    def setUp(self):
        self.rp_user = _user("rp@x.com", Role.RECEIVER)
        self.rp = ReceiverProfile.objects.create(user=self.rp_user)
        self.donor_user = _user("donor@x.com", Role.DONOR)
        self.donor = DonorProfile.objects.create(
            user=self.donor_user, blood_group="A+", division="Dhaka",
            district="Dhaka", available=True, consent_contact_sharing=True,
        )
        self.req = BloodRequest.objects.create(
            receiver=self.rp, patient_name="P", required_blood_group="A+",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=EmergencyLevel.NORMAL,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000000",
        )
        # matching signal should have created the match
        self.match = DonorMatch.objects.filter(
            request=self.req, donor=self.donor
        ).first()
        if not self.match:
            from matching.engine import run_match_for_request
            run_match_for_request(self.req, persist=True)
            self.match = DonorMatch.objects.get(request=self.req, donor=self.donor)

    def test_donor_can_accept(self):
        c = APIClient()
        c.force_authenticate(user=self.donor_user)
        r = c.post("/api/responses/create/", {
            "match": self.match.id, "status": "accepted",
        }, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(
            DonorResponse.objects.get(match=self.match).status, "accepted"
        )

    def test_other_donor_cannot_respond(self):
        other_user = _user("other_donor@x.com", Role.DONOR)
        c = APIClient()
        c.force_authenticate(user=other_user)
        r = c.post("/api/responses/create/", {
            "match": self.match.id, "status": "accepted",
        }, format="json")
        self.assertEqual(r.status_code, 403)
