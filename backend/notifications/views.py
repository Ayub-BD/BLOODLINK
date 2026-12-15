from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        u = self.request.user
        qs = Notification.objects.filter(receiver=u)
        unread_only = self.request.query_params.get("unread") == "true"
        if unread_only:
            qs = qs.filter(is_read=False)
        return qs


@api_view(["PATCH"])
def mark_read(request, pk):
    obj = get_object_or_404(Notification, pk=pk, receiver=request.user)
    obj.is_read = True
    obj.save(update_fields=["is_read"])
    return Response(NotificationSerializer(obj).data)


@api_view(["POST"])
def mark_all_read(request):
    Notification.objects.filter(receiver=request.user, is_read=False).update(is_read=True)
    return Response({"detail": "All notifications marked read."})
