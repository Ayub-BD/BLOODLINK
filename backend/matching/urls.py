from django.urls import path

from .views import match_detail, match_refresh

app_name = "matching"

urlpatterns = [
    path("<int:request_id>/", match_detail, name="detail"),
    path("<int:request_id>/refresh/", match_refresh, name="refresh"),
]
