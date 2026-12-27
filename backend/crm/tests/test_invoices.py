import uuid
from datetime import timedelta
from unittest.mock import patch

from django.core.management import call_command

from crm.models import Invoice
from crm.tests.base import ApiTestCase


class InvoiceTests(ApiTestCase):
    def body(self, **extra):
        return {
            "client": self.romashka.pk,
            "title": "Сайт",
            "amount": "1500.50",
            "due_on": (self.today + timedelta(days=7)).isoformat(),
            "idempotency_key": str(uuid.uuid4()),
            **extra,
        }

    def test_create(self):
        response = self.as_anna.post("/api/invoices", self.body(), format="json")
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.data["status"], "issued")
        self.assertEqual(response.data["balance"], "1500.50")
        self.assertEqual(response.data["number"], f"{self.today.year}-{response.data['id']:04d}")
        sent = self.as_anna.post("/api/invoices", self.body(sent=True), format="json")
        self.assertEqual(sent.data["status"], "awaiting")

    def test_retry_does_not_create_a_second_invoice(self):
        body = self.body()
        first = self.as_anna.post("/api/invoices", body, format="json")
        second = self.as_anna.post("/api/invoices", body, format="json")
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(len(second.data["events"]), 1)
        other = self.make_client(self.anna, "Другой")
        for change in ({"client": other.pk}, {"amount": "1.00"}):
            response = self.as_anna.post("/api/invoices", {**body, **change}, format="json")
            self.assertError(response, 409, "idempotency_conflict")
        self.assertEqual(Invoice.objects.count(), 2)

    def test_phone_search_ignores_formatting(self):
        self.as_anna.patch(
            f"/api/clients/{self.romashka.pk}", {"phone": "+380 (67) 555-44-33"}, format="json"
        )
        for query, count in (("+380675554433", 1), ("067 555 44 33", 1), ("5554433", 1), ("0999", 0)):
            with self.subTest(query=query):
                found = self.as_anna.get("/api/clients", {"search": query}).data["count"]
                self.assertEqual(found, count)

    def test_due_date_cannot_precede_issue_date(self):
        yesterday = (self.today - timedelta(days=1)).isoformat()
        response = self.as_anna.post("/api/invoices", self.body(due_on=yesterday), format="json")
        self.assertError(response, 400, "due_before_issue", "due_on")

    def test_paid_statuses_cannot_be_set_by_hand(self):
        url = f"/api/invoices/{self.invoice.pk}/status"
        for status in ("paid", "partial"):
            for api in (self.as_anna, self.as_owner):
                response = api.post(url, {"status": status}, format="json")
                self.assertError(response, 400, "status_automatic")
        response = self.as_anna.post(url, {"status": "awaiting"}, format="json")
        self.assertEqual(response.data["status"], "awaiting")
        self.pay(self.as_anna, self.invoice, "1.00")
        response = self.as_anna.post(url, {"status": "issued"}, format="json")
        self.assertError(response, 409, "status_automatic")

    def test_changing_the_amount_recalculates_status(self):
        url = f"/api/invoices/{self.invoice.pk}"
        self.pay(self.as_anna, self.invoice, "400.00")
        response = self.as_anna.patch(url, {"amount": "399.99"}, format="json")
        self.assertError(response, 400, "amount_below_paid", "amount")
        response = self.as_anna.patch(url, {"amount": "400.00"}, format="json")
        self.assertEqual((response.data["status"], response.data["balance"]), ("paid", "0.00"))
        response = self.as_anna.patch(
            url, {"amount": "500.00"}, format="json", headers={"Accept-Language": "en"}
        )
        self.assertEqual((response.data["status"], response.data["balance"]), ("partial", "100.00"))
        self.assertIn("400.00 → 500.00", response.data["events"][0]["comment"])


class OverdueTests(ApiTestCase):
    def days(self, invoice):
        return self.as_anna.get(f"/api/invoices/{invoice.pk}").data["days_overdue"]

    def test_days_are_counted_from_the_day_after_the_due_date(self):
        for due_in, expected in ((1, 0), (0, 0), (-1, 1), (-45, 45)):
            with self.subTest(due_in=due_in):
                self.assertEqual(self.days(self.make_invoice(self.romashka, due_in=due_in)), expected)

    def test_becomes_overdue_as_time_passes(self):
        later = self.today + timedelta(days=13)
        with patch("django.utils.timezone.localdate", return_value=later):
            self.assertEqual(self.days(self.invoice), 3)
            self.assertEqual(self.as_anna.get("/api/debts").data["summary"]["overdue"], "1000.00")

    def test_closed_invoices_leave_the_report(self):
        paid = self.make_invoice(self.romashka, "300.00", due_in=-20)
        refunded = self.make_invoice(self.romashka, "500.00", due_in=-20)
        partial = self.make_invoice(self.romashka, "800.00", due_in=-40)
        self.pay(self.as_anna, paid, "300.00")
        self.pay(self.as_anna, refunded, "200.00")
        self.pay(self.as_anna, partial, "50.00")
        self.as_owner.post(
            f"/api/invoices/{refunded.pk}/status",
            {"status": "refunded", "comment": "Возврат"},
            format="json",
        )
        self.assertEqual(self.days(paid), 0)
        self.assertEqual(self.days(refunded), 0)
        report = self.as_anna.get("/api/debts").data
        row = report["clients"][0]
        self.assertEqual(
            {invoice["id"] for invoice in row["invoices"]}, {self.invoice.pk, partial.pk}
        )
        self.assertEqual((row["outstanding"], row["overdue"]), ("1750.00", "750.00"))
        self.assertEqual(row["max_days_overdue"], 40)
        summary = report["summary"]
        self.assertEqual((summary["outstanding"], summary["overdue"]), ("1750.00", "750.00"))
        # 300 + 50; the refunded invoice's 200 is not income.
        self.assertEqual(summary["received_this_month"], "350.00")
        aging = {bucket["code"]: bucket["amount"] for bucket in summary["aging"]}
        self.assertEqual(
            aging, {"not_due": "1000.00", "d1_30": "0.00", "d31_60": "750.00", "d61_plus": "0.00"}
        )
        overdue = self.as_anna.get("/api/invoices", {"state": "overdue"}).data["results"]
        self.assertEqual([invoice["id"] for invoice in overdue], [partial.pk])

    def test_client_totals_match_the_report(self):
        self.make_invoice(self.romashka, "250.00", due_in=-5)
        client = self.as_anna.get(f"/api/clients/{self.romashka.pk}").data
        self.assertEqual((client["outstanding"], client["overdue"]), ("1250.00", "250.00"))
        self.assertEqual((client["invoices_count"], client["open_invoices_count"]), (2, 2))

    def test_owner_filters_by_manager(self):
        other = self.make_client(self.boris, "Другой")
        self.make_invoice(other, "77.00")
        report = self.as_owner.get("/api/debts", {"manager": self.boris.pk}).data
        self.assertEqual(report["summary"]["outstanding"], "77.00")
        self.assertEqual(self.as_owner.get("/api/debts").data["summary"]["outstanding"], "1077.00")


class SeedTests(ApiTestCase):
    def test_seed_refuses_to_touch_existing_data(self):
        call_command("seed_demo", verbosity=0)
        self.assertEqual(Invoice.objects.count(), 1)
