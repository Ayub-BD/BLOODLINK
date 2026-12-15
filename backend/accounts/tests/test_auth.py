"""Tests for authentication: registration, login, role redirects, JWT."""
from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from accounts.roles import Role


class DonorRegistrationTests(TestCase):
    def test_donor_register_creates_donor_profile(self):
        c = APIClient()
        payload = {
            "email": "donor@x.com", "full_name": "Test Donor",
            "phone": "+8801711111111", "password": "StrongPass123",
            "password2": "StrongPass123",
            "blood_group": "O-", "division": "Dhaka", "district": "Dhaka",
            "city": "Mohakhali", "available": True,
            "consent_contact_sharing": True,
        }
        r = c.post("/api/auth/register/donor/", payload, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["role"], Role.DONOR)
        self.assertTrue(User.objects.filter(email="donor@x.com").exists())
        from donors.models import DonorProfile
        self.assertTrue(DonorProfile.objects.filter(user__email="donor@x.com").exists())

    def test_password_mismatch_rejected(self):
        c = APIClient()
        payload = {
            "email": "donor2@x.com", "full_name": "X", "phone": "+8801711111112",
            "password": "StrongPass123", "password2": "DifferentPass123",
            "blood_group": "O-", "division": "Dhaka", "district": "Dhaka",
            "consent_contact_sharing": True,
        }
        r = c.post("/api/auth/register/donor/", payload, format="json")
        self.assertEqual(r.status_code, 400)

    def test_consent_required(self):
        c = APIClient()
        payload = {
            "email": "donor3@x.com", "full_name": "X", "phone": "+8801711111113",
            "password": "StrongPass123", "password2": "StrongPass123",
            "blood_group": "O-", "division": "Dhaka", "district": "Dhaka",
            "consent_contact_sharing": False,
        }
        r = c.post("/api/auth/register/donor/", payload, format="json")
        self.assertEqual(r.status_code, 400)


class ReceiverRegistrationTests(TestCase):
    def test_receiver_register_creates_receiver_profile(self):
        c = APIClient()
        payload = {
            "email": "rec@x.com", "full_name": "Receiver",
            "phone": "+8801811111111", "password": "StrongPass123",
            "password2": "StrongPass123",
        }
        r = c.post("/api/auth/register/receiver/", payload, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["role"], Role.RECEIVER)


class LoginTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="login@x.com", password="StrongPass123", role=Role.RECEIVER,
            phone="+8801811111112", full_name="Login",
        )

    def test_email_login(self):
        c = APIClient()
        r = c.post("/api/auth/login/", {"email": "login@x.com", "password": "StrongPass123"},
                   format="json")
        self.assertEqual(r.status_code, 200)
        self.assertIn("access", r.json())

    def test_phone_login(self):
        c = APIClient()
        r = c.post("/api/auth/login/", {"email": "+8801811111112", "password": "StrongPass123"},
                   format="json")
        self.assertEqual(r.status_code, 200)

    def test_wrong_password(self):
        c = APIClient()
        r = c.post("/api/auth/login/", {"email": "login@x.com", "password": "wrong"},
                   format="json")
        self.assertEqual(r.status_code, 400)

    def test_me_requires_auth(self):
        c = APIClient()
        r = c.get("/api/auth/me/")
        self.assertEqual(r.status_code, 401)


class AdminLoginTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="adm@x.com", password="adminpassword123",
            full_name="Admin", phone="+8801111111111",
        )

    def test_admin_login_succeeds(self):
        c = APIClient()
        r = c.post("/api/auth/admin/login/",
                   {"email": "adm@x.com", "password": "adminpassword123"},
                   format="json")
        self.assertEqual(r.status_code, 200)

    def test_non_admin_rejected(self):
        u = User.objects.create_user(
            email="rec@x.com", password="StrongPass123", role=Role.RECEIVER,
            phone="+8801811111111",
        )
        c = APIClient()
        r = c.post("/api/auth/admin/login/",
                   {"email": "rec@x.com", "password": "StrongPass123"},
                   format="json")
        self.assertEqual(r.status_code, 403)
