"""Tests for the rating system."""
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


class RatingTests(TestCase):
    def setUp(self):
        self.rp_user = User.objects.create_user(
            email="rp@x.com", password="StrongPass123", role=Role.RECEIVER,
            phone="+8801811111111", full_name="RP",
        )
        self.rp = ReceiverProfile.objects.create(user=self.rp_user)
        self.donor_user = User.objects.create_user(
            email="donor@x.com", password="StrongPass123", role=Role.DONOR,
            phone="+8801711111111", full_name="Donor",
        )
        self.donor = DonorProfile.objects.create(
            user=self.donor_user, blood_group="O-", division="Dhaka",
            district="Dhaka", available=True, consent_contact_sharing=True,
        )
        self.req = BloodRequest.objects.create(
            receiver=self.rp, patient_name="P", required_blood_group="O-",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=EmergencyLevel.NORMAL,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000000",
        )
        self.match, _ = DonorMatch.objects.get_or_create(
            request=self.req, donor=self.donor,
            defaults={
                "suitability_score": 110,
                "score_breakdown": {},
                "location_relation": "same",
            },
        )
        DonorResponse.objects.create(
            match=self.match, donor=self.donor, request=self.req,
            status="accepted", responded_at=timezone.now(),
        )
        # Mark request fulfilled via the model API
        admin = User.objects.create_superuser(
            email="adm@x.com", password="adminpassword123",
            full_name="Admin", phone="+8801111111111",
        )
        self.req.mark_status(RequestStatus.FULFILLED, by_user=admin)

    def test_review_creation_updates_donor_rating(self):
        c = APIClient()
        c.force_authenticate(user=self.rp_user)
        r = c.post("/api/reviews/", {
            "donor": self.donor.id, "request": self.req.id,
            "rating": 5, "feedback": "Excellent",
        }, format="json")
        self.assertEqual(r.status_code, 201, r.json() if hasattr(r, "json") else None)
        self.donor.refresh_from_db()
        self.assertEqual(float(self.donor.rating_avg), 5.0)
        self.assertEqual(self.donor.rating_count, 1)

    def test_duplicate_review_prevented(self):
        c = APIClient()
        c.force_authenticate(user=self.rp_user)
        c.post("/api/reviews/", {
            "donor": self.donor.id, "request": self.req.id,
            "rating": 5, "feedback": "Excellent",
        }, format="json")
        r2 = c.post("/api/reviews/", {
            "donor": self.donor.id, "request": self.req.id,
            "rating": 4, "feedback": "Dup",
        }, format="json")
        self.assertEqual(r2.status_code, 400)

    def test_review_only_for_fulfilled(self):
        # Create a new pending request and try to review → should fail.
        rp2 = User.objects.create_user(
            email="rp2@x.com", password="x", role=Role.RECEIVER, phone="+8801822222222",
        )
        rp2_profile = ReceiverProfile.objects.create(user=rp2)
        req2 = BloodRequest.objects.create(
            receiver=rp2_profile, patient_name="P", required_blood_group="O-",
            hospital_name="H", hospital_location="L", division="Dhaka", district="Dhaka",
            required_quantity=1, emergency_level=EmergencyLevel.NORMAL,
            required_date=date.today() + timedelta(days=2),
            patient_contact_number="+8801900000001",
        )
        c = APIClient()
        c.force_authenticate(user=rp2)
        r = c.post("/api/reviews/", {
            "donor": self.donor.id, "request": req2.id,
            "rating": 4, "feedback": "x",
        }, format="json")
        self.assertEqual(r.status_code, 400)
