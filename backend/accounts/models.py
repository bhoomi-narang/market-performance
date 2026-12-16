from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        OFFICE_USER = "OFFICE_USER", "Office User"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.OFFICE_USER,
    )

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = self.Role.ADMIN

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"