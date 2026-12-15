from __future__ import annotations

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class ReviewListView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Review.objects.select_related("donor__user", "request", "reviewer")
    filterset_fields = ["donor", "request", "rating"]
    ordering_fields = ["created_at", "rating"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ReviewCreateSerializer
        return ReviewSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        return ctx

    def perform_create(self, serializer):
        serializer.save()
