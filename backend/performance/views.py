from rest_framework.viewsets import ModelViewSet

from .models import Region, Vessel
from .serializers import RegionSerializer, VesselSerializer
from .permissions import IsAdminOrReadOnly
from .models import DailyPerformance
from .serializers import DailyPerformanceSerializer

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.utils.dateparse import parse_date

from .models import Vessel, DailyPerformance

from django.db.models import Sum
from django.db.models import Q



class RegionViewSet(ModelViewSet):
    queryset = Region.objects.all()
    serializer_class = RegionSerializer
    permission_classes = [IsAdminOrReadOnly]


class VesselViewSet(ModelViewSet):
    queryset = Vessel.objects.select_related("region").all()
    serializer_class = VesselSerializer
    permission_classes = [IsAdminOrReadOnly]

class DailyPerformanceViewSet(ModelViewSet):

    queryset = DailyPerformance.objects.select_related(
        "vessel",
        "vessel__region",
    ).all()

    serializer_class = DailyPerformanceSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()

        vessel_id = self.request.query_params.get("vessel_id")
        region_id = self.request.query_params.get("region_id")
        from_date = self.request.query_params.get("from_date")
        to_date = self.request.query_params.get("to_date")

        if vessel_id:
            queryset = queryset.filter(vessel_id=vessel_id)

        if region_id:
            queryset = queryset.filter(vessel__region_id=region_id)

        if from_date:
            queryset = queryset.filter(date__gte=from_date)

        if to_date:
            queryset = queryset.filter(date__lte=to_date)

        return queryset

class VesselDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        vessel_id = request.query_params.get("vessel_id")
        from_date = request.query_params.get("from_date")
        to_date = request.query_params.get("to_date")

        # Validate vessel selection
        if not vessel_id:
            return Response(
                {"error": "vessel_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            vessel = Vessel.objects.get(id=vessel_id)
        except (Vessel.DoesNotExist, ValueError):
            return Response(
                {"error": "Invalid vessel selected."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate date parameters
        start_date = None
        end_date = None

        if from_date:
            start_date = parse_date(from_date)
            if not start_date:
                return Response(
                    {"error": "Invalid from_date. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if to_date:
            end_date = parse_date(to_date)
            if not end_date:
                return Response(
                    {"error": "Invalid to_date. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if start_date and end_date and start_date > end_date:
            return Response(
                {"error": "from_date cannot be later than to_date."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Retrieve vessel performance records
        records = DailyPerformance.objects.filter(
            vessel=vessel
        ).order_by("date")

        if start_date:
            records = records.filter(date__gte=start_date)

        if end_date:
            records = records.filter(date__lte=end_date)

        data = [
            {
                "date": record.date.isoformat(),
                "hire_rate": float(record.hire_rate),
                "market_rate": float(record.market_rate),
                "hs_code": record.hs_code,
            }
            for record in records
        ]

        return Response(data)

class AggregatedDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from_date = request.query_params.get("from_date")
        to_date = request.query_params.get("to_date")

        # Validate dates
        start_date = None
        end_date = None

        if from_date:
            start_date = parse_date(from_date)

            if not start_date:
                return Response(
                    {"error": "Invalid from_date. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if to_date:
            end_date = parse_date(to_date)

            if not end_date:
                return Response(
                    {"error": "Invalid to_date. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if start_date and end_date and start_date > end_date:
            return Response(
                {"error": "from_date cannot be later than to_date."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Retrieve all performance records
        records = DailyPerformance.objects.all()

        if start_date:
            records = records.filter(date__gte=start_date)

        if end_date:
            records = records.filter(date__lte=end_date)

        # Calculate daily totals across all vessels
        daily_totals = list(
            records.values("date")
            .annotate(
                total_hire_rate=Sum("hire_rate"),
                total_market_rate=Sum("market_rate")
            )
            .order_by("date")
        )

        # Calculate overall totals for selected date range
        overall_totals = records.aggregate(
            total_hire_rate=Sum("hire_rate"),
            total_market_rate=Sum("market_rate")
        )

        # Convert dates and Decimal values into JSON-friendly values
        response_data = {
            "total_hire_rate": float(
                overall_totals["total_hire_rate"] or 0
            ),
            "total_market_rate": float(
                overall_totals["total_market_rate"] or 0
            ),
            "daily_totals": [
                {
                    "date": item["date"].isoformat(),
                    "total_hire_rate": float(item["total_hire_rate"]),
                    "total_market_rate": float(item["total_market_rate"]),
                }
                for item in daily_totals
            ]
        }

        return Response(response_data)