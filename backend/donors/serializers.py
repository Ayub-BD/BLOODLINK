from __future__ import annotations

from rest_framework import serializers

from accounts.serializers import UserSerializer
from donors.models import DonorProfile


class DonorProfileReadSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    days_since_last_donation = serializers.SerializerMethodField()
    donation_interval_completed = serializers.SerializerMethodField()
    eligible = serializers.SerializerMethodField()

    class Meta:
        model = DonorProfile
        fields = (
            "id", "user", "blood_group", "division", "district", "city",
            "address", "last_donation_date", "available",
            "consent_contact_sharing", "profile_picture",
            "rating_avg", "rating_count",
            "days_since_last_donation", "donation_interval_completed",
            "eligible", "created_at", "updated_at",
        )

    def get_days_since_last_donation(self, obj):
        return obj.days_since_last_donation()

    def get_donation_interval_completed(self, obj):
        return obj.donation_interval_completed()

    def get_eligible(self, obj):
        return obj.available and obj.donation_interval_completed()


class DonorProfileUpdateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", required=False)
    phone = serializers.CharField(source="user.phone", required=False, allow_blank=True)
    full_name = serializers.CharField(source="user.full_name", required=False, allow_blank=True)

    class Meta:
        model = DonorProfile
        fields = (
            "email", "phone", "full_name",
            "blood_group", "division", "district", "city", "address",
            "last_donation_date", "available", "consent_contact_sharing",
            "profile_picture",
        )

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", None)
        if user_data:
            for k, v in user_data.items():
                setattr(instance.user, k, v)
            instance.user.save()
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        return instance


class AvailabilitySerializer(serializers.Serializer):
    available = serializers.BooleanField()
