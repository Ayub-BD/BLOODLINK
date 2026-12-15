from django.contrib import admin

from .models import DonorProfile


@admin.register(DonorProfile)
class DonorProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "blood_group", "division", "district",
                    "available", "rating_avg", "rating_count")
    list_filter = ("blood_group", "available", "division")
    search_fields = ("user__email", "user__full_name", "user__phone", "city")
    autocomplete_fields = ("user",)
