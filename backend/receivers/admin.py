from django.contrib import admin

from .models import ReceiverProfile


@admin.register(ReceiverProfile)
class ReceiverProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "address", "created_at")
    search_fields = ("user__email", "user__full_name", "user__phone")
    autocomplete_fields = ("user",)
