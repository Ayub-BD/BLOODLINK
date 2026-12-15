"""Root URL configuration for the BLOODLINK project."""
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)

urlpatterns = [
    # Native Django admin retained at /django-admin/ as required.
    path("django-admin/", admin.site.urls),

    # Custom BloodLink API
    path("api/auth/", include("accounts.urls")),
    path("api/donors/", include("donors.urls")),
    path("api/receivers/", include("receivers.urls")),
    path("api/requests/", include("blood_requests.urls")),
    path("api/matching/", include("matching.urls")),
    path("api/responses/", include("blood_requests.response_urls")),
    path("api/reviews/", include("reviews.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/admin/", include("analytics.admin_urls")),

    # API schema
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]
