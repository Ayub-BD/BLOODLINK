from django.urls import path

from .views import (
    AdminDonorListView,
    AdminReceiverListView,
    AdminRequestListView,
    activity_logs,
    create_follow_up,
    dashboard,
    delayed_responses,
    toggle_donor_suspension,
)

app_name = "analytics"

urlpatterns = [
    path("dashboard/", dashboard, name="dashboard"),
    path("analytics/", dashboard, name="analytics"),  # alias per spec
    path("donors/", AdminDonorListView.as_view(), name="donors"),
    path("donors/<int:pk>/suspend/", toggle_donor_suspension, name="donor-suspend"),
    path("receivers/", AdminReceiverListView.as_view(), name="receivers"),
    path("requests/", AdminRequestListView.as_view(), name="requests"),
    path("delayed-responses/", delayed_responses, name="delayed-responses"),
    path("follow-ups/", create_follow_up, name="follow-ups"),
    path("activity-logs/", activity_logs, name="activity-logs"),
]
