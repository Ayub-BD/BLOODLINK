from django.contrib import admin

from .models import BloodRequest, DonationHistory, DonorMatch, DonorResponse


@admin.register(BloodRequest)
class BloodRequestAdmin(admin.ModelAdmin):
    list_display = ("request_id", "patient_name", "required_blood_group",
                    "emergency_level", "status", "division", "district",
                    "created_at")
    list_filter = ("status", "emergency_level", "required_blood_group", "division")
    search_fields = ("request_id", "patient_name", "hospital_name",
                     "receiver__user__email")
    readonly_fields = ("status_changed_by", "status_changed_at")


@admin.register(DonorMatch)
class DonorMatchAdmin(admin.ModelAdmin):
    list_display = ("request", "donor", "suitability_score",
                    "location_relation", "is_excluded")
    list_filter = ("is_excluded", "location_relation")
    search_fields = ("request__request_id", "donor__user__email")


@admin.register(DonorResponse)
class DonorResponseAdmin(admin.ModelAdmin):
    list_display = ("request", "donor", "status", "created_at", "responded_at")
    list_filter = ("status",)


@admin.register(DonationHistory)
class DonationHistoryAdmin(admin.ModelAdmin):
    list_display = ("donor", "request", "donated_at", "recorded_by")
