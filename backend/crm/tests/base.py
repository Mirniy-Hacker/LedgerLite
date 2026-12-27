import uuid
from datetime import timedelta
from decimal import Decimal

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import Role, User
from crm import services


def make_user(username, role=Role.MANAGER, **extra):
    user = User(username=username, role=role, first_name=username.title(), **extra)
    user.set_unusable_password()
    user.save()
    return user


def api_for(user):
    client = APIClient()
    client.force_login(user)
    return client


class Fixtures:
    def make_people(self):
        self.owner = make_user("owner", Role.OWNER)
        self.anna = make_user("anna")
        self.boris = make_user("boris")
        self.today = timezone.localdate()

    def make_client(self, manager, name="ТОВ Ромашка"):
        return services.create_client(manager, name=name)

    def make_invoice(self, client, amount="1000.00", due_in=10, issued_ago=100, **extra):
        return services.create_invoice(
            client.manager,
            client_id=client.pk,
            title="Услуги",
            amount=Decimal(amount),
            issued_on=self.today - timedelta(days=issued_ago),
            due_on=self.today + timedelta(days=due_in),
            **extra,
        )

    def payment_body(self, amount, **extra):
        return {
            "amount": amount,
            "paid_on": self.today.isoformat(),
            "idempotency_key": str(uuid.uuid4()),
            **extra,
        }

    def pay(self, api, invoice, amount, **extra):
        body = self.payment_body(amount, **extra)
        return api.post(f"/api/invoices/{invoice.pk}/payments", body, format="json")


class ApiTestCase(Fixtures, TestCase):
    def setUp(self):
        cache.clear()
        self.make_people()
        self.as_owner = api_for(self.owner)
        self.as_anna = api_for(self.anna)
        self.as_boris = api_for(self.boris)
        self.romashka = self.make_client(self.anna)
        self.invoice = self.make_invoice(self.romashka)

    def assertError(self, response, status, code, field=None):
        self.assertEqual(response.status_code, status, response.content.decode())
        self.assertEqual(response.data["code"], code)
        if field:
            self.assertIn(field, response.data["fields"])
