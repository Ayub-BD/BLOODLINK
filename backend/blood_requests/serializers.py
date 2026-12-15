from __future__ import annotations

from rest_framework import serializers

from accounts.blood_data import BLOOD_GROUP_SET
from blood_requests.models import BloodRequest, DonorMatch, DonorResponse


class BloodRequestSerializer(serializers.ModelSerializer):
    receiver_email = serializers.SerializerMethodField()
    emergency_label = serializers.SerializerMethodField()

    class Meta:
        model = BloodRequest
        fields = (
            "id", "request_id", "receiver", "receiver_email",
            "patient_name", "required_blood_group",
            "hospital_name", "hospital_location",
            "division", "district", "city",
            "required_quantity", "emergency_level", "emergency_label",
            "additional_instructions", "required_date",
            "patient_contact_number",
            "status", "is_demo",
            "created_at", "updated_at",
            "status_changed_by", "status_changed_at",
        )
        read_only_fields = (
            "id", "request_id", "receiver", "receiver_email",
            "status", "is_demo",
            "created_at", "updated_at",
            "status_changed_by", "status_changed_at",
        )

    def get_receiver_email(self, obj):
        return obj.receiver.user.email

    def get_emergency_label(self, obj):
        return obj.get_emergency_level_display()


class BloodRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRequest
        fields = (
            "id", "request_id",
            "patient_name", "required_blood_group",
            "hospital_name", "hospital_location",
            "division", "district", "city",
            "required_quantity", "emergency_level",
            "additional_instructions", "required_date",
            "patient_contact_number",
        )
        read_only_fields = ("id", "request_id")

    def validate_required_blood_group(self, value):
        if value not in BLOOD_GROUP_SET:
            raise serializers.ValidationError("Invalid blood group.")
        return value

    def validate_required_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value


class BloodRequestStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["pending", "fulfilled", "cancelled"])


class DonorResponseSerializer(serializers.ModelSerializer):
    request_id = serializers.CharField(source="request.request_id", read_only=True)
    donor_name = serializers.SerializerMethodField()
    donor_blood_group = serializers.CharField(source="donor.blood_group", read_only=True)

    class Meta:
        model = DonorResponse
        fields = (
            "id", "request", "request_id", "donor", "donor_name", "donor_blood_group",
            "match", "status", "note", "created_at", "responded_at", "completed_at",
        )
        read_only_fields = ("donor", "responded_at", "completed_at", "match", "request")

    def get_donor_name(self, obj):
        return obj.donor.user.full_name or obj.donor.user.email


class DonorResponseCreateSerializer(serializers.Serializer):
    match = serializers.PrimaryKeyRelatedField(queryset=DonorMatch.objects.all())
    status = serializers.ChoiceField(choices=["accepted", "rejected", "completed"])
    note = serializers.CharField(required=False, allow_blank=True)
