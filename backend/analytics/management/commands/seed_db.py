"""Seed BloodLink with realistic demo data.

Usage::

    python manage.py seed_db

This command is **idempotent-by-email** — running it twice will not create
duplicate users. It does NOT delete existing data.
"""
from __future__ import annotations

from datetime import date, timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import User
from accounts.roles import Role
from blood_requests.models import BloodRequest, EmergencyLevel
from donors.models import DonorProfile
from matching.engine import run_match_for_request
from receivers.models import ReceiverProfile
from reviews.models import Review


# ---------------------------------------------------------------------------
# Demo data plan
# ---------------------------------------------------------------------------
DONOR_SEED = [
    # name, email, phone, blood_group, division, district, city,
    # last_donation_days_ago (None=never), available
    ("Arif Hossain",   "arif.donor@demo.bloodlink",   "+8801711111111", "O-",  "Dhaka",      "Dhaka",       "Mohakhali",   None, True),
    ("Nadia Islam",    "nadia.donor@demo.bloodlink",  "+8801722222222", "O+",  "Dhaka",      "Dhaka",       "Mirpur",      30,  True),
    ("Tanvir Rahman",  "tanvir.donor@demo.bloodlink", "+8801733333333", "A+",  "Dhaka",      "Gazipur",     "Gazipur Sadar", 200, True),
    ("Sadia Khan",     "sadia.donor@demo.bloodlink",  "+8801744444444", "A-",  "Chattogram", "Chattogram",  "Agrabad",     140, True),
    ("Rakib Hasan",    "rakib.donor@demo.bloodlink",  "+8801755555555", "B+",  "Rajshahi",   "Rajshahi",    "Boalia",      None, True),
    ("Farhana Akter",  "farhana.donor@demo.bloodlink","+8801766666666", "B-",  "Khulna",     "Khulna",      "Sonadanga",   60,  False),
    ("Imran Kabir",    "imran.donor@demo.bloodlink",  "+8801777777777", "AB+", "Sylhet",     "Sylhet",      "Zindabazar",  None, True),
    ("Maliha Chowdhury","maliha.donor@demo.bloodlink","+8801788888888", "AB-", "Barishal",   "Barishal",    "Circuit House", 150, True),
    ("Sabbir Ahmed",   "sabbir.donor@demo.bloodlink", "+8801799999999", "O+",  "Dhaka",      "Narayanganj", "Chashara",    None, True),
    ("Rumana Begum",   "rumana.donor@demo.bloodlink", "+8801701010101", "A+",  "Dhaka",      "Dhaka",       "Uttara",      None, True),
    ("Kamrul Islam",   "kamrul.donor@demo.bloodlink", "+8801702020202", "O-",  "Dhaka",      "Dhaka",       "Dhanmondi",   None, True),
    ("Zinia Rahman",   "zinia.donor@demo.bloodlink",  "+8801703030303", "B+",  "Rajshahi",   "Bogura",      "Bogura Sadar",130, True),
]

RECEIVER_SEED = [
    ("Karim Uddin", "karim.receiver@demo.bloodlink", "+8801811111111"),
    ("Lubna Sultana", "lubna.receiver@demo.bloodlink", "+8801822222222"),
]

REQUEST_SEED = [
    # receiver_email, patient_name, blood_group, hospital, location,
    # division, district, city, qty, emergency, days_offset (required_date)
    ("karim.receiver@demo.bloodlink",  "Karim's father", "O-", "Square Hospital",
     "18/B Bir Uttam Mir Shawkat Sarak", "Dhaka", "Dhaka", "Mohakhali",
     2, EmergencyLevel.CRITICAL, 2),
    ("lubna.receiver@demo.bloodlink", "Lubna's mother", "A+", "United Hospital",
     "Plot 15, Road 71, Gulshan", "Dhaka", "Dhaka", "Gulshan",
     3, EmergencyLevel.URGENT, 5),
    ("karim.receiver@demo.bloodlink", "Rina Begum", "B+", "Chattogram Medical",
     "Hospital Road", "Chattogram", "Chattogram", "Agrabad",
     1, EmergencyLevel.NORMAL, 10),
]


class Command(BaseCommand):
    help = "Seed BloodLink with demo data marked as is_demo=True."

    def add_arguments(self, parser):
        parser.add_argument("--reset-demo", action="store_true",
                            help="Delete previously seeded demo rows first.")

    @transaction.atomic
    def handle(self, *args, **options):
        reset = options["reset_demo"]
        if reset:
            self._purge_demo()

        pwd = settings.DEMO_PASSWORD
        # ---- Admin (only if none exists) ----
        admin_email = "admin@bloodlink.local"
        admin, created = User.objects.get_or_create(
            email=admin_email,
            defaults={
                "full_name": "BloodLink Admin",
                "role": Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "phone": "+8801600000000",
            },
        )
        if created:
            admin.set_password(pwd)
            admin.save()
            self.stdout.write(self.style.SUCCESS(f"Created admin → {admin_email} / {pwd}"))
        else:
            self.stdout.write(f"Admin already exists → {admin_email}")

        # ---- Donors ----
        donors_created = 0
        for (name, email, phone, bg, div, dst, city, days_ago, available) in DONOR_SEED:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "full_name": name,
                    "phone": phone,
                    "role": Role.DONOR,
                },
            )
            if created:
                user.set_password(pwd)
                user.save()
            profile, pcreated = DonorProfile.objects.get_or_create(
                user=user,
                defaults={
                    "blood_group": bg,
                    "division": div,
                    "district": dst,
                    "city": city,
                    "available": available,
                    "consent_contact_sharing": True,
                    "last_donation_date": (
                        date.today() - timedelta(days=days_ago) if days_ago else None
                    ),
                },
            )
            if pcreated:
                donors_created += 1
            else:
                # keep profile updated for re-runs
                profile.blood_group = bg
                profile.division = div
                profile.district = dst
                profile.city = city
                profile.available = available
                profile.consent_contact_sharing = True
                profile.last_donation_date = (
                    date.today() - timedelta(days=days_ago) if days_ago else None
                )
                profile.save()
        self.stdout.write(self.style.SUCCESS(f"Donors ready ({donors_created} new)."))

        # ---- Receivers ----
        for (name, email, phone) in RECEIVER_SEED:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "full_name": name,
                    "phone": phone,
                    "role": Role.RECEIVER,
                },
            )
            if created:
                user.set_password(pwd)
                user.save()
            ReceiverProfile.objects.get_or_create(user=user)
        self.stdout.write(self.style.SUCCESS("Receivers ready."))

        # ---- Requests + matching ----
        for (remail, patient, bg, hospital, loc, div, dst, city, qty, emerg, days_off) in REQUEST_SEED:
            receiver = ReceiverProfile.objects.get(user__email=remail)
            req, created = BloodRequest.objects.get_or_create(
                receiver=receiver, patient_name=patient, hospital_name=hospital,
                defaults={
                    "required_blood_group": bg,
                    "hospital_location": loc,
                    "division": div,
                    "district": dst,
                    "city": city,
                    "required_quantity": qty,
                    "emergency_level": emerg,
                    "required_date": date.today() + timedelta(days=days_off),
                    "patient_contact_number": receiver.user.phone,
                    "is_demo": True,
                },
            )
            if created:
                run_match_for_request(req, persist=True)
                self.stdout.write(f"Created demo request {req.request_id} → matched.")
            else:
                run_match_for_request(req, persist=True)

        # ---- One fulfilled example with a rating ----
        self._seed_fulfilled_example(pwd)

        self.stdout.write(self.style.SUCCESS("Demo data seeding complete."))

    def _purge_demo(self):
        n = 0
        # Cascade will remove profiles/matches etc.
        n += User.objects.filter(email__endswith="@demo.bloodlink").count()
        User.objects.filter(email__endswith="@demo.bloodlink").delete()
        BloodRequest.objects.filter(is_demo=True).delete()
        self.stdout.write(self.style.WARNING(f"Purged {n} demo users + demo requests."))

    def _seed_fulfilled_example(self, pwd):
        from django.utils import timezone

        receiver_email = "demo.fulfilled.receiver@demo.bloodlink"
        donor_email = "demo.fulfilled.donor@demo.bloodlink"

        receiver_user, _ = User.objects.get_or_create(
            email=receiver_email,
            defaults={
                "full_name": "Fulfilled Receiver",
                "phone": "+8801899999999",
                "role": Role.RECEIVER,
            },
        )
        if not receiver_user.has_usable_password() or not receiver_user.check_password(pwd):
            receiver_user.set_password(pwd)
            receiver_user.save()
        receiver, _ = ReceiverProfile.objects.get_or_create(user=receiver_user)

        donor_user, _ = User.objects.get_or_create(
            email=donor_email,
            defaults={
                "full_name": "Fulfilled Donor",
                "phone": "+8801888888888",
                "role": Role.DONOR,
            },
        )
        if not donor_user.check_password(pwd):
            donor_user.set_password(pwd)
            donor_user.save()
        donor, _ = DonorProfile.objects.get_or_create(
            user=donor_user,
            defaults={
                "blood_group": "O-",
                "division": "Dhaka",
                "district": "Dhaka",
                "city": "Mohakhali",
                "available": True,
                "consent_contact_sharing": True,
                "last_donation_date": date.today() - timedelta(days=10),
            },
        )

        req, _ = BloodRequest.objects.get_or_create(
            receiver=receiver, patient_name="Demo Fulfilled Patient",
            hospital_name="Demo Hospital",
            defaults={
                "required_blood_group": "O-",
                "hospital_location": "Demo Road",
                "division": "Dhaka",
                "district": "Dhaka",
                "city": "Mohakhali",
                "required_quantity": 1,
                "emergency_level": EmergencyLevel.URGENT,
                "required_date": date.today() - timedelta(days=5),
                "patient_contact_number": receiver_user.phone,
                "is_demo": True,
                "status": "fulfilled",
                "status_changed_by": receiver_user,
                "status_changed_at": timezone.now() - timedelta(days=2),
            },
        )
        # ensure donor was matched, accepted, completed
        from blood_requests.models import DonorMatch, DonorResponse, DonationHistory
        match, _ = DonorMatch.objects.get_or_create(
            request=req, donor=donor,
            defaults={
                "suitability_score": 110,
                "score_breakdown": {"exact_blood_group": 40,
                                    "same_location": 30,
                                    "available": 20,
                                    "interval_completed": 10},
                "location_relation": "same",
            },
        )
        DonorResponse.objects.update_or_create(
            match=match,
            defaults={
                "donor": donor,
                "request": req,
                "status": "completed",
                "responded_at": timezone.now() - timedelta(days=3),
                "completed_at": timezone.now() - timedelta(days=2),
            },
        )
        DonationHistory.objects.get_or_create(
            donor=donor, request=req,
            defaults={"recorded_by": receiver_user},
        )

        Review.objects.update_or_create(
            donor=donor, request=req,
            defaults={
                "reviewer": receiver_user,
                "rating": 5,
                "feedback": "Very responsive donor, arrived at the hospital on time.",
            },
        )
        donor.update_rating()
