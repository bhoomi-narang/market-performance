from django.db import models


class Region(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Vessel(models.Model):
    name = models.CharField(max_length=150)
    region = models.ForeignKey(
        Region,
        on_delete=models.PROTECT,
        related_name="vessels",
    )
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "region"],
                name="unique_vessel_name_per_region",
            )
        ]

    def __str__(self):
        return f"{self.name} - {self.region.name}"

class DailyPerformance(models.Model):
    vessel = models.ForeignKey(
        Vessel,
        on_delete=models.PROTECT,
        related_name="performance_records",
    )

    date = models.DateField()

    market_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    hire_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    hs_code = models.CharField(max_length=20)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "vessel__name"]

        constraints = [
            models.UniqueConstraint(
                fields=["vessel", "date"],
                name="unique_vessel_performance_per_day",
            ),
            models.CheckConstraint(
                condition=models.Q(market_rate__gte=0),
                name="market_rate_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(hire_rate__gte=0),
                name="hire_rate_non_negative",
            ),
        ]

        indexes = [
            models.Index(fields=["date"]),
            models.Index(fields=["vessel", "date"]),
        ]

    def __str__(self):
        return f"{self.vessel.name} - {self.date}"