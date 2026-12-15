from __future__ import annotations

from rest_framework import serializers

from blood_requests.models import BloodRequest
from donors.models import DonorProfile

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()
    request_id = serializers.CharField(source="request.request_id", read_only=True)
    donor_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = (
            "id", "donor", "donor_name", "request", "request_id",
            "reviewer", "reviewer_name",
            "rating", "feedback", "created_at",
        )
        read_only_fields = ("reviewer", "created_at", "donor", "request")


class ReviewCreateSerializer(serializers.Serializer):
    donor = serializers.PrimaryKeyRelatedField(queryset=DonorProfile.objects.all())
    request = serializers.PrimaryKeyRelatedField(queryset=BloodRequest.objects.all())
    rating = serializers.IntegerField(min_value=1, max_value=5)
    feedback = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        u = self.context["request"].user
        req = attrs["request"]
        donor = attrs["donor"]
        # The request must be FULFILLED.
        if req.status != "fulfilled":
            raise serializers.ValidationError(
                "Reviews are only allowed for fulfilled requests."
            )
        # The reviewer must be the receiver who owned the request.
        if u.role == "receiver":
            if req.receiver.user_id != u.id:
                raise serializers.ValidationError(
                    "You can only review donors for your own requests."
                )
        elif not (u.is_superuser or u.is_staff or u.role == "admin"):
            raise serializers.ValidationError("Not allowed.")
        # No duplicate (also enforced by unique_together).
        if Review.objects.filter(donor=donor, request=req).exists():
            raise serializers.ValidationError(
                "A review already exists for this donor and request."
            )
        return attrs

    def create(self, validated_data):
        u = self.context["request"].user
        review = Review.objects.create(
            donor=validated_data["donor"],
            request=validated_data["request"],
            reviewer=u,
            rating=validated_data["rating"],
            feedback=validated_data.get("feedback", ""),
        )
        # Update donor aggregate rating.
        validated_data["donor"].update_rating()
        return review
