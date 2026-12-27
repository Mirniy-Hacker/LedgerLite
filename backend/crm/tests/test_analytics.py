from datetime import timedelta
from decimal import Decimal

from django.db import connection
from django.test.utils import CaptureQueriesContext

from crm import analytics
from crm.tests.base import ApiTestCase


class AnalyticsTests(ApiTestCase):
    """The base case holds one open invoice of Anna's: 1000, issued 100 days ago, not due."""

    def setUp(self):
        super().setUp()
        self.lavka = self.make_client(self.boris, "Лавка")

    def report(self, api, **query):
        response = api.get("/api/analytics", query)
        self.assertEqual(response.status_code, 200, response.content.decode())
        return response.data

    def test_issued_received_and_debt_over_the_period(self):
        invoice = self.make_invoice(self.romashka, "600.00", due_in=-5, issued_ago=5)
        self.pay(self.as_anna, invoice, "250.00")
        data = self.report(self.as_anna, months=3)
        self.assertEqual(data["issued"], {"amount": "600.00", "count": 1})
        self.assertEqual(data["received"], {"amount": "250.00", "count": 1})
        self.assertEqual(data["debt"]["outstanding"], "1350.00")
        self.assertEqual(data["debt"]["overdue"], "350.00")
        self.assertEqual(data["debt"]["overdue_clients"], 1)
        self.assertEqual(len(data["months"]), 3)
        self.assertEqual(data["months"][-1]["month"], self.today.replace(day=1).isoformat())
        self.assertEqual(data["months"][-1]["received"], "250.00")
        self.assertEqual(self.report(self.as_anna, months=12)["issued"]["amount"], "1600.00")

    def test_months_add_up_to_the_totals(self):
        for issued_ago, amount in ((0, "10.10"), (40, "20.20"), (75, "30.30")):
            invoice = self.make_invoice(self.romashka, amount, issued_ago=issued_ago)
            self.pay(self.as_anna, invoice, "5.05")
        data = self.report(self.as_anna, months=12)
        for name in ("issued", "received"):
            by_month = sum(Decimal(row[name]) for row in data["months"])
            self.assertEqual(by_month, Decimal(data[name]["amount"]))

    def test_discipline_compares_payments_with_due_dates(self):
        late = self.make_invoice(self.romashka, "600.00", due_in=-10, issued_ago=30)
        for amount, paid_ago in (("100.00", 10), ("100.01", 6), ("100.02", 0)):
            day = self.today - timedelta(days=paid_ago)
            self.pay(self.as_anna, late, amount, paid_on=day.isoformat())
        data = self.report(self.as_anna, months=12, client=self.romashka.pk)
        self.assertEqual(data["discipline"], {"payments": 3, "on_time": 1, "average_delay": 7})
        # A stranger's client gives nothing away, and the overview does not mention it at all.
        foreign = self.report(self.as_boris, months=12, client=self.romashka.pk)
        self.assertEqual(foreign["discipline"], {"payments": 0, "on_time": 0, "average_delay": 0})
        self.assertNotIn("discipline", self.report(self.as_anna))

    def test_refunds_and_voided_payments_are_left_out(self):
        self.pay(self.as_anna, self.invoice, "300.00")
        payment = self.invoice.payments.get()
        self.as_anna.post(f"/api/payments/{payment.pk}/void", {"reason": "ошибка"}, format="json")
        self.assertEqual(self.report(self.as_anna)["received"]["count"], 0)

        self.pay(self.as_anna, self.invoice, "400.00")
        body = {"status": "refunded", "comment": "отказ"}
        self.as_owner.post(f"/api/invoices/{self.invoice.pk}/status", body, format="json")
        data = self.report(self.as_anna, months=12)
        self.assertEqual(data["issued"]["amount"], "0.00")
        self.assertEqual(data["received"]["amount"], "0.00")
        self.assertEqual(data["debt"]["outstanding"], "0.00")
        self.assertEqual(data["recent_payments"], [])

    def test_aging_matches_the_debts_report_on_every_boundary(self):
        for days in (-1, 0, 1, 30, 31, 60, 61, 90):
            self.make_invoice(self.romashka, f"{100 + days}.00", due_in=-days)
        for query in ({}, {"manager": self.anna.pk}, {"manager": self.boris.pk}):
            debts = self.as_owner.get("/api/debts", query).data["summary"]
            data = self.report(self.as_owner, **query)
            self.assertEqual(data["aging"], debts["aging"])
            self.assertEqual(data["debt"]["outstanding"], debts["outstanding"])
            self.assertEqual(data["debt"]["overdue"], debts["overdue"])

    def test_a_manager_gets_only_their_own_figures(self):
        foreign = self.make_invoice(self.lavka, "9000.00", due_in=-40, issued_ago=50)
        self.pay(self.as_boris, foreign, "1000.00")
        for query in ({}, {"manager": self.boris.pk}, {"client": self.lavka.pk}):
            data = self.report(self.as_anna, **query)
            self.assertNotIn("managers", data)
            self.assertEqual(data["received"]["amount"], "0.00")
            self.assertEqual(data["debt"]["overdue"], "0.00")
            self.assertEqual(data["recent_payments"], [])
        self.assertEqual(self.report(self.as_owner)["received"]["amount"], "1000.00")

    def test_a_manager_answer_never_depends_on_colleagues(self):
        """Whatever a colleague earns, the bytes a manager receives stay the same."""
        urls = [
            "/api/analytics",
            f"/api/analytics?manager={self.boris.pk}",
            f"/api/analytics?client={self.lavka.pk}&months=12",
            "/api/debts",
            f"/api/debts?manager={self.boris.pk}",
        ]
        before = [self.as_anna.get(url).content for url in urls]
        foreign = self.make_invoice(self.lavka, "98765.43", due_in=-70, issued_ago=80)
        self.pay(self.as_boris, foreign, "4321.09")
        self.report(self.as_owner)
        after = [self.as_anna.get(url) for url in urls]
        self.assertEqual([response.content for response in after], before)
        for response in after:
            body = response.content.decode()
            for secret in ("Лавка", "Boris", "98765", "4321"):
                self.assertNotIn(secret, body)
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            self.assertIn("Cookie", response.headers["Vary"])

    def test_access_is_applied_before_aggregation(self):
        """Every query behind a manager's report is limited to that manager."""
        with CaptureQueriesContext(connection) as queries:
            self.report(self.as_anna)
        money = [q["sql"] for q in queries if "crm_invoice" in q["sql"] or "crm_payment" in q["sql"]]
        self.assertGreaterEqual(len(money), 6)
        for sql in money:
            self.assertIn(f'"crm_client"."manager_id" = {self.anna.pk}', sql)

    def test_the_owner_compares_the_whole_team(self):
        invoice = self.make_invoice(self.lavka, "500.00", due_in=-2, issued_ago=9)
        self.pay(self.as_boris, invoice, "200.00")
        for query in ({"months": 12}, {"months": 12, "manager": self.anna.pk}):
            team = self.report(self.as_owner, **query)["managers"]
            rows = {row["manager"]["id"]: row for row in team}
            self.assertEqual(rows[self.boris.pk]["received"], "200.00")
            self.assertEqual(rows[self.boris.pk]["overdue"], "300.00")
            self.assertEqual(rows[self.boris.pk]["clients"], 1)
            self.assertEqual(rows[self.anna.pk]["issued"], "1000.00")
            self.assertEqual(rows[self.anna.pk]["overdue"], "0.00")

    def test_client_filter_and_validation(self):
        other = self.make_client(self.anna, "Вторая")
        self.make_invoice(other, "77.00", issued_ago=0)
        data = self.report(self.as_anna, client=other.pk)
        self.assertEqual(data["issued"]["amount"], "77.00")
        self.assertEqual(data["debt"]["outstanding"], "77.00")
        self.assertError(self.as_anna.get("/api/analytics", {"months": 5}), 400, "invalid")
        self.assertIn(self.client.get("/api/analytics").status_code, (401, 403))

    def test_period_starts_on_the_first_day_across_a_year_boundary(self):
        january = self.today.replace(month=1, day=31)
        self.assertEqual(
            analytics._first_month(january, 3), january.replace(year=january.year - 1, month=11, day=1)
        )
        self.assertEqual(analytics._first_month(january, 1), january - timedelta(days=30))


class OrderingTests(ApiTestCase):
    def test_invoices_sort_by_what_is_still_owed(self):
        small = self.make_invoice(self.romashka, "300.00")
        paid = self.make_invoice(self.romashka, "5000.00")
        self.pay(self.as_anna, paid, "5000.00")
        rows = self.as_anna.get("/api/invoices", {"ordering": "-balance"}).data["results"]
        self.assertEqual([r["id"] for r in rows], [self.invoice.pk, small.pk, paid.pk])
        rows = self.as_anna.get("/api/invoices", {"ordering": "amount"}).data["results"]
        self.assertEqual([r["id"] for r in rows], [small.pk, self.invoice.pk, paid.pk])

    def test_clients_sort_by_debt_and_unknown_fields_are_refused(self):
        self.make_client(self.anna, "Аврора")
        rows = self.as_anna.get("/api/clients", {"ordering": "-outstanding"}).data["results"]
        self.assertEqual([r["name"] for r in rows], ["ТОВ Ромашка", "Аврора"])
        for path in ("clients", "invoices"):
            response = self.as_anna.get(f"/api/{path}", {"ordering": "manager__password"})
            self.assertError(response, 400, "invalid")
