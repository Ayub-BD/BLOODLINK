from django.urls import path

from .response_views import (
    DonorResponseDetailView,
    DonorResponseListView,
    create_response,
)

app_name = "responses"

urlpatterns = [
    path("", DonorResponseListView.as_view(), name="list"),
    path("create/", create_response, name="create"),
    path("<int:pk>/", DonorResponseDetailView.as_view(), name="detail"),
]
