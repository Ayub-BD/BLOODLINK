from django.urls import path

from .views import MyReceiverProfileView

app_name = "receivers"

urlpatterns = [
    path("me/", MyReceiverProfileView.as_view(), name="me"),
]
