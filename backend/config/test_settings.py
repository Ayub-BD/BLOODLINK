"""Test settings layer.

We run the test suite against an in-memory SQLite DB for speed. The full
production stack uses PostgreSQL.
"""
from .settings import *  # noqa: F401,F403

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}
# Disable migrations for speed; create tables directly via the ORM.
class _DisableMigrations:
    def __contains__(self, item) -> bool:
        return True

    def __getitem__(self, item):
        return None


MIGRATION_MODULES = _DisableMigrations()

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
CORS_ALLOWED_ORIGINS = ["http://testserver"]
