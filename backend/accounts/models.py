from django.contrib.auth.models import AbstractUser
from django.contrib.auth.models import UserManager as DjangoUserManager
from django.db import models


class Role(models.TextChoices):
    MANAGER = "manager", "Менеджер"
    OWNER = "owner", "Владелец"


class UserManager(DjangoUserManager):
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault("role", Role.OWNER)
        return super().create_superuser(username, email, password, **extra_fields)


class User(AbstractUser):
    # New accounts get the least privileged role unless told otherwise.
    role = models.CharField("роль", max_length=16, choices=Role.choices, default=Role.MANAGER)

    objects = UserManager()

    @property
    def is_owner(self):
        return self.role == Role.OWNER

    @property
    def display_name(self):
        return self.get_full_name() or self.username
