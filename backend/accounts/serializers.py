from __future__ import annotations

from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id", "email", "full_name", "phone", "role",
            "is_staff", "is_superuser", "is_suspended",
            "date_joined", "last_login",
        )
        read_only_fields = (
            "id", "role", "is_staff", "is_superuser", "is_suspended",
            "date_joined", "last_login",
        )


class DonorRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=8)
    password2 = serializers.CharField(write_only=True, required=True)
    blood_group = serializers.CharField(required=True)
    division = serializers.CharField(required=True)
    district = serializers.CharField(required=True)
    city = serializers.CharField(required=True, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    last_donation_date = serializers.DateField(required=False, allow_null=True)
    available = serializers.BooleanField(required=False, default=True)
    consent_contact_sharing = serializers.BooleanField(required=True)
    profile_picture = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = (
            "email", "full_name", "phone", "password", "password2",
            "blood_group", "division", "district", "city", "address",
            "last_donation_date", "available", "consent_contact_sharing",
            "profile_picture",
        )

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        from .blood_data import BLOOD_GROUP_SET
        if attrs["blood_group"] not in BLOOD_GROUP_SET:
            raise serializers.ValidationError({"blood_group": "Invalid blood group."})
        if not attrs.get("consent_contact_sharing"):
            raise serializers.ValidationError(
                {"consent_contact_sharing": "Donor must consent to contact sharing."}
            )
        return attrs

    def create(self, validated_data):
        from donors.models import DonorProfile
        from .roles import Role

        password = validated_data.pop("password")
        validated_data.pop("password2")
        profile_fields = (
            "blood_group", "division", "district", "city", "address",
            "last_donation_date", "available", "consent_contact_sharing",
            "profile_picture",
        )
        profile_data = {k: validated_data.pop(k) for k in profile_fields if k in validated_data}

        user = User.objects.create_user(
            email=validated_data["email"],
            password=password,
            full_name=validated_data.get("full_name", ""),
            phone=validated_data.get("phone", ""),
            role=Role.DONOR,
        )
        DonorProfile.objects.create(user=user, **profile_data)
        return user


class ReceiverRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=8)
    password2 = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ("email", "full_name", "phone", "password", "password2")

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        from receivers.models import ReceiverProfile
        from .roles import Role

        password = validated_data.pop("password")
        validated_data.pop("password2")
        user = User.objects.create_user(
            email=validated_data["email"],
            password=password,
            full_name=validated_data.get("full_name", ""),
            phone=validated_data.get("phone", ""),
            role=Role.RECEIVER,
        )
        ReceiverProfile.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        from django.contrib.auth import authenticate

        email = attrs.get("email", "").strip()
        password = attrs.get("password", "")
        # Allow login by email OR phone.
        user = None
        if "@" in email:
            user = authenticate(request=self.context.get("request"),
                                username=email, password=password)
        else:
            # phone login: look up by phone then verify password
            from .models import User
            cand = User.objects.filter(phone=email).first()
            if cand and cand.check_password(password):
                user = cand

        if not user or not user.is_active:
            raise serializers.ValidationError({"detail": "Invalid credentials."})
        if user.is_suspended:
            raise serializers.ValidationError({"detail": "Account suspended. Contact admin."})
        attrs["user"] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=8)
