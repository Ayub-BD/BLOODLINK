from django.urls import path

from .views import (
    AdminLoginView,
    DonorRegisterView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    ReceiverRegisterView,
    RefreshView,
)

app_name = "accounts"

urlpatterns = [
    path("register/donor/", DonorRegisterView.as_view(), name="register-donor"),
    path("register/receiver/", ReceiverRegisterView.as_view(), name="register-receiver"),
    path("login/", LoginView.as_view(), name="login"),
    path("admin/login/", AdminLoginView.as_view(), name="admin-login"),
    path("refresh/", RefreshView.as_view(), name="refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("password-reset/", PasswordResetRequestView.as_view(), name="password-reset"),
    path("password-reset/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
]
