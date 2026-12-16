from rest_framework import serializers
from .models import DailyPerformance
from .models import Region, Vessel


class RegionSerializer(serializers.ModelSerializer):

    class Meta:
        model = Region
        fields = [
            "id",
            "name",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_name(self, value):
        value = value.strip()

        queryset = Region.objects.filter(name__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "A region with this name already exists."
            )

        return value


class VesselSerializer(serializers.ModelSerializer):

    region_name = serializers.CharField(
        source="region.name",
        read_only=True,
    )

    class Meta:
        model = Vessel
        fields = [
            "id",
            "name",
            "region",
            "region_name",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        name = attrs.get(
            "name",
            self.instance.name if self.instance else "",
        ).strip()

        region = attrs.get(
            "region",
            self.instance.region if self.instance else None,
        )

        if not region:
            raise serializers.ValidationError(
                {"region": "A valid region is required."}
            )

        queryset = Vessel.objects.filter(
            name__iexact=name,
            region=region,
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                {"name": "This vessel already exists in this region."}
            )

        attrs["name"] = name
        return attrs

class DailyPerformanceSerializer(serializers.ModelSerializer):

    region_id = serializers.IntegerField(write_only=True)

    vessel_name = serializers.CharField(
        source="vessel.name",
        read_only=True,
    )

    region_name = serializers.CharField(
        source="vessel.region.name",
        read_only=True,
    )

    class Meta:
        model = DailyPerformance

        fields = [
            "id",
            "date",
            "region_id",
            "region_name",
            "vessel",
            "vessel_name",
            "market_rate",
            "hire_rate",
            "hs_code",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_market_rate(self, value):
        if value < 0:
            raise serializers.ValidationError("Market rate cannot be negative.")
        return value

    def validate_hire_rate(self, value):
        if value < 0:
            raise serializers.ValidationError("Hire rate cannot be negative.")
        return value

    def validate(self, attrs):

        vessel = attrs.get(
            "vessel",
            self.instance.vessel if self.instance else None,
        )

        region_id = attrs.get(
            "region_id",
            vessel.region_id if vessel else None,
        )

        if not vessel:
            raise serializers.ValidationError({
                "vessel": "A valid vessel is required."
            })

        if vessel.region_id != region_id:
            raise serializers.ValidationError({
                "region_id": "The selected vessel does not belong to this region."
            })

        date = attrs.get(
            "date",
            self.instance.date if self.instance else None,
        )

        if not date:
            raise serializers.ValidationError({
                "date": "Date is required."
            })

        duplicate_records = DailyPerformance.objects.filter(
            vessel=vessel,
            date=date,
        )

        if self.instance:
            duplicate_records = duplicate_records.exclude(
                pk=self.instance.pk
            )

        if duplicate_records.exists():
            raise serializers.ValidationError({
                "date": "Performance data already exists for this vessel on this date."
            })

        return attrs

    def create(self, validated_data):
        validated_data.pop("region_id")
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data.pop("region_id", None)
        return super().update(instance, validated_data)