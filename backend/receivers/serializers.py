from __future__ import annotations

from rest_framework import serializers

from accounts.serializers import UserSerializer

from .models import ReceiverProfile


class ReceiverProfileReadSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = ReceiverProfile
        fields = ("id", "user", "address", "created_at", "updated_at")


class ReceiverProfileUpdateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", required=False)
    phone = serializers.CharField(source="user.phone", required=False, allow_blank=True)
    full_name = serializers.CharField(source="user.full_name", required=False, allow_blank=True)

    class Meta:
        model = ReceiverProfile
        fields = ("email", "phone", "full_name", "address")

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
