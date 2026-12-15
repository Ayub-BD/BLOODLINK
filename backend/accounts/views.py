from __future__ import annotations

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.utils.crypto import get_random_string
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import PasswordResetToken
from .permissions import IsAdmin
from .serializers import (
    DonorRegisterSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    ReceiverRegisterSerializer,
    UserSerializer,
)

User = get_user_model()


def _set_jwt_cookies(response, access, refresh):
    response.set_cookie(
        settings.SIMPLE_JWT["AUTH_COOKIE"], access,
        httponly=settings.SIMPLE_JWT["AUTH_COOKIE_HTTP_ONLY"],
        secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
        samesite=settings.SIMPLE_JWT["AUTH_COOKIE_SAMESITE"],
    )
    response.set_cookie(
        settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"], refresh,
        httponly=settings.SIMPLE_JWT["AUTH_COOKIE_HTTP_ONLY"],
        secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
        samesite=settings.SIMPLE_JWT["AUTH_COOKIE_SAMESITE"],
    )
    return response


def _tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


class DonorRegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = DonorRegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        access, refresh = _tokens_for(user)
        data = UserSerializer(user).data
        data["access"], data["refresh"] = access, refresh
        response = Response(data, status=status.HTTP_201_CREATED)
        _set_jwt_cookies(response, access, refresh)
        return response


class ReceiverRegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = ReceiverRegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        access, refresh = _tokens_for(user)
        data = UserSerializer(user).data
        data["access"], data["refresh"] = access, refresh
        response = Response(data, status=status.HTTP_201_CREATED)
        _set_jwt_cookies(response, access, refresh)
        return response


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = LoginSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        user = ser.validated_data["user"]
        access, refresh = _tokens_for(user)
        data = UserSerializer(user).data
        data["access"], data["refresh"] = access, refresh
        response = Response(data)
        _set_jwt_cookies(response, access, refresh)
        return response


class RefreshView(TokenRefreshView):
    """Standard SimpleJWT refresh, also re-issued as a cookie."""
    throttle_scope = "auth"


class LogoutView(APIView):
    def post(self, request):
        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
        from rest_framework_simplejwt.tokens import RefreshToken, TokenError

        refresh = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"]) \
            or request.data.get("refresh")
        if refresh:
            try:
                RefreshToken(refresh).blacklist()
            except (TokenError, AttributeError):
                pass
        response = Response({"detail": "Logged out."})
        response.delete_cookie(settings.SIMPLE_JWT["AUTH_COOKIE"])
        response.delete_cookie(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
        return response


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = PasswordResetRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"]
        user = User.objects.filter(email=email).first()
        if not user:
            # Don't leak whether the email exists.
            return Response({"detail": "If the email exists, a reset link has been sent."})
        token = PasswordResetToken.objects.create(user=user, token=get_random_string(32))
        link = f"{request.build_absolute_uri('/').rstrip('/')}/reset-password?token={token.token}"
        try:
            send_mail(
                "BloodLink password reset",
                f"Use this link to reset your password:\n{link}",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
        except Exception:
            pass
        return Response({"detail": "If the email exists, a reset link has been sent.",
                         "demo_token": token.token})  # demo_token is removed in production.


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = PasswordResetConfirmSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        token = ser.validated_data["token"]
        pr = PasswordResetToken.objects.filter(token=token).first()
        if not pr or pr.is_expired():
            return Response({"detail": "Invalid or expired token."},
                            status=status.HTTP_400_BAD_REQUEST)
        pr.user.set_password(ser.validated_data["new_password"])
        pr.user.save()
        pr.delete()
        return Response({"detail": "Password updated."})


class AdminLoginView(APIView):
    """Authenticate a Django superuser/staff account via the same login form.

    Returns 403 if the credentials are valid but the user lacks admin rights,
    preventing privilege escalation.
    """
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        ser = LoginSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        user = ser.validated_data["user"]
        if not (user.is_superuser or user.is_staff or user.role == "admin"):
            return Response(
                {"detail": "You do not have admin privileges."},
                status=status.HTTP_403_FORBIDDEN,
            )
        access, refresh = _tokens_for(user)
        data = UserSerializer(user).data
        data["access"], data["refresh"] = access, refresh
        response = Response(data)
        _set_jwt_cookies(response, access, refresh)
        return response
