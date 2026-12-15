from __future__ import annotations

from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            "id", "title", "body", "kind", "is_read",
            "related_request", "created_at",
        )
        read_only_fields = (
            "id", "title", "body", "kind", "related_request", "created_at",
        )
