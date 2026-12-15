from django.urls import path

from .views import (
    DonorListView,
    MyDonorProfileView,
    my_donation_history,
    my_incoming_requests,
    update_availability,
)

app_name = "donors"

urlpatterns = [
    path("", DonorListView.as_view(), name="list"),
    path("me/", MyDonorProfileView.as_view(), name="me"),
    path("availability/", update_availability, name="availability"),
    path("history/", my_donation_history, name="history"),
    path("incoming-requests/", my_incoming_requests, name="incoming-requests"),
]
