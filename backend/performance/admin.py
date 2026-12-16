from django.contrib import admin

from .models import Region, Vessel
from .models import DailyPerformance

@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "is_active", "created_at")
    search_fields = ("name",)
    list_filter = ("is_active",)


@admin.register(Vessel)
class VesselAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "region", "is_active")
    search_fields = ("name", "region__name")
    list_filter = ("region", "is_active")

@admin.register(DailyPerformance)
class DailyPerformanceAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "date",
        "vessel",
        "market_rate",
        "hire_rate",
        "hs_code",
    )

    list_filter = (
        "date",
        "vessel__region",
    )

    search_fields = (
        "vessel__name",
        "hs_code",
    )

    date_hierarchy = "date"