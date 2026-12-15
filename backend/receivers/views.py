from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework import generics

from accounts.permissions import IsReceiver
from receivers.models import ReceiverProfile
from receivers.serializers import (
    ReceiverProfileReadSerializer,
    ReceiverProfileUpdateSerializer,
)


class MyReceiverProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsReceiver]

    def get_object(self):
        return get_object_or_404(ReceiverProfile, user=self.request.user)

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return ReceiverProfileUpdateSerializer
        return ReceiverProfileReadSerializer
