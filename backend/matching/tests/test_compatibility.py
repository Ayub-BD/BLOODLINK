"""Tests for blood compatibility table."""
from django.test import TestCase

from accounts.blood_data import (
    BLOOD_COMPATIBILITY,
    BLOOD_GROUP_SET,
    compatible_donor_groups,
    is_compatible_donor,
    is_exact_match,
)


class BloodCompatibilityTests(TestCase):
    def test_all_eight_groups_present(self):
        self.assertEqual(
            set(BLOOD_COMPATIBILITY.keys()),
            {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"},
        )

    def test_a_plus(self):
        self.assertEqual(
            set(compatible_donor_groups("A+")), {"A+", "A-", "O+", "O-"}
        )

    def test_a_minus(self):
        self.assertEqual(set(compatible_donor_groups("A-")), {"A-", "O-"})

    def test_b_plus(self):
        self.assertEqual(
            set(compatible_donor_groups("B+")), {"B+", "B-", "O+", "O-"}
        )

    def test_b_minus(self):
        self.assertEqual(set(compatible_donor_groups("B-")), {"B-", "O-"})

    def test_ab_plus_universal(self):
        self.assertEqual(
            set(compatible_donor_groups("AB+")), BLOOD_GROUP_SET
        )

    def test_ab_minus(self):
        self.assertEqual(
            set(compatible_donor_groups("AB-")), {"AB-", "A-", "B-", "O-"}
        )

    def test_o_plus(self):
        self.assertEqual(set(compatible_donor_groups("O+")), {"O+", "O-"})

    def test_o_minus_universal_donor(self):
        self.assertEqual(set(compatible_donor_groups("O-")), {"O-"})

    def test_exact_match(self):
        self.assertTrue(is_exact_match("A+", "A+"))
        self.assertFalse(is_exact_match("A+", "B+"))

    def test_compatible_donor(self):
        self.assertTrue(is_compatible_donor("O-", "A+"))
        self.assertTrue(is_compatible_donor("O-", "AB+"))
        self.assertFalse(is_compatible_donor("A+", "B+"))
        self.assertFalse(is_compatible_donor("B+", "A-"))

    def test_unknown_group_raises(self):
        with self.assertRaises(ValueError):
            compatible_donor_groups("Z+")
