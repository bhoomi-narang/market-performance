from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    AggregatedDashboardView,
    RegionViewSet,
    VesselViewSet,
    DailyPerformanceViewSet,
    VesselDashboardView,
)

router = DefaultRouter()

router.register("regions", RegionViewSet)
router.register("vessels", VesselViewSet)
router.register("performance", DailyPerformanceViewSet)

urlpatterns = [
    path(
        "dashboard/vessel/",
        VesselDashboardView.as_view(),
        name="vessel-dashboard",
    ),
    path("", include(router.urls)),
    path(
        "dashboard/aggregated/",
        AggregatedDashboardView.as_view(),
        name="aggregated-dashboard"
    ),
]