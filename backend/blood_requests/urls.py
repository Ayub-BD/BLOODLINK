from django.urls import path

from .views import (
    BloodRequestDetailView,
    BloodRequestListView,
    change_request_status,
)

app_name = "blood_requests"

urlpatterns = [
    path("", BloodRequestListView.as_view(), name="list"),
    path("<int:pk>/", BloodRequestDetailView.as_view(), name="detail"),
    path("<int:pk>/status/", change_request_status, name="status"),
]
