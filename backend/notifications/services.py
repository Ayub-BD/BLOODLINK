from __future__ import annotations

from django.conf import settings
from django.core.mail import send_mail

from .models import Notification


def notify(*, receiver, title: str, body: str, kind: str = "system",
           related_request=None) -> Notification:
    """Create an in-app notification and best-effort email.

    The email is sent only when SMTP is configured (host/user present). The
    in-app notification is always created.
    """
    obj = Notification.objects.create(
        receiver=receiver, title=title, body=body, kind=kind,
        related_request=related_request,
    )
    if settings.EMAIL_HOST and settings.EMAIL_HOST_USER:
        try:
            send_mail(
                subject=title,
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[receiver.email],
                fail_silently=True,
            )
        except Exception:
            # Email must never break the user flow.
            pass
    return obj
