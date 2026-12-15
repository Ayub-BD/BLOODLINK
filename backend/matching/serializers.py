from __future__ import annotations

from rest_framework import serializers

from matching.engine import run_match_for_request


class MatchResultSerializer(serializers.Serializer):
    """Lightweight passthrough serializer — matching output is a dict."""
    def to_representation(self, instance: dict) -> dict:
        return instance
