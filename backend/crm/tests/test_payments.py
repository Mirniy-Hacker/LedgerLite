import threading
import uuid
from datetime import timedelta
from decimal import Decimal

from django.db import IntegrityError, close_old_connections, connection, transaction
from django.test import TransactionTestCase

from crm import services
from crm.errors import BusinessError
from crm.models import Invoice, Payment
from crm.tests.base import ApiTestCase, Fixtures


class PartialPaymentTests(ApiTestCase):
    def test_several_payments_move_balance_and_status(self):
        steps = [
            ("333.33", "666.67", "partial"),
            ("333.33", "333.34", "partial"),
            ("0.01", "333.33", "partial"),
            ("333.33", "0.00", "paid"),
        ]
        for index, (amount, balance, status) in enumerate(steps):
            response = self.pay(self.as_anna, self.invoice, amount, allow_similar=index > 0)
            self.assertEqual(response.status_code, 201, response.content)
            self.assertEqual(response.data["balance"], balance)
            self.assertEqual(response.data["status"], status)
        self.assertEqual(response.data["paid_amount"], "1000.00")
        self.assertEqual(len(response.data["payments"]), 4)
        kinds = [event["kind"] for event in response.data["events"]]
        self.assertEqual(kinds, ["payment_added"] * 4 + ["created"])

    def test_overpayment_is_rejected(self):
        self.pay(self.as_anna, self.invoice, "600.00")
        response = self.pay(self.as_anna, self.invoice, "400.01")
        self.assertError(response, 400, "overpayment", "amount")
        self.pay(self.as_anna, self.invoice, "400.00")
        self.assertError(self.pay(self.as_anna, self.invoice, "0.01"), 409, "already_paid")
        self.invoice.refresh_from_db()
        self.assertEqual(self.invoice.paid_amount, Decimal("1000.00"))

    def test_bad_amounts_and_dates_are_rejected(self):
        for amount in ("0", "-5", "10.001", "abc", "", "NaN", "Infinity", "99999999999.00"):
            with self.subTest(amount=amount):
                self.assertError(
                    self.pay(self.as_anna, self.invoice, amount), 400, "invalid", "amount"
                )
        tomorrow = (self.today + timedelta(days=1)).isoformat()
        response = self.pay(self.as_anna, self.invoice, "10", paid_on=tomorrow)
        self.assertError(response, 400, "date_in_future", "paid_on")
        self.assertEqual(Payment.objects.count(), 0)

    def test_retry_with_same_key_does_not_pay_twice(self):
        body = self.payment_body("1000.00")
        url = f"/api/invoices/{self.invoice.pk}/payments"
        first = self.as_anna.post(url, body, format="json")
        second = self.as_anna.post(url, body, format="json")
        self.assertEqual((first.status_code, second.status_code), (201, 200))
        self.assertEqual(second.data["paid_amount"], "1000.00")
        self.assertEqual(Payment.objects.count(), 1)

    def test_key_cannot_be_reused_for_different_data(self):
        body = self.payment_body("100.00")
        url = f"/api/invoices/{self.invoice.pk}/payments"
        self.as_anna.post(url, body, format="json")
        response = self.as_anna.post(url, {**body, "amount": "200.00"}, format="json")
        self.assertError(response, 409, "idempotency_conflict")
        other = self.make_invoice(self.romashka)
        response = self.as_anna.post(f"/api/invoices/{other.pk}/payments", body, format="json")
        self.assertError(response, 409, "idempotency_conflict")

    def test_key_is_required(self):
        body = self.payment_body("100.00")
        del body["idempotency_key"]
        response = self.as_anna.post(
            f"/api/invoices/{self.invoice.pk}/payments", body, format="json"
        )
        self.assertError(response, 400, "invalid", "idempotency_key")

    def test_similar_payment_needs_confirmation(self):
        self.pay(self.as_anna, self.invoice, "100.00")
        self.assertError(self.pay(self.as_anna, self.invoice, "100.00"), 409, "similar_payment")
        response = self.pay(self.as_anna, self.invoice, "100.00", allow_similar=True)
        self.assertEqual(response.data["paid_amount"], "200.00")

    def test_voiding_restores_balance_and_keeps_history(self):
        payment_id = self.pay(self.as_anna, self.invoice, "1000.00").data["payments"][0]["id"]
        url = f"/api/payments/{payment_id}/void"
        self.assertError(self.as_anna.post(url, {"reason": " "}, format="json"), 400, "invalid")
        response = self.as_anna.post(url, {"reason": "Ошибка в сумме"}, format="json")
        self.assertEqual(response.data["status"], "awaiting")
        self.assertEqual(response.data["balance"], "1000.00")
        self.assertEqual(response.data["payments"][0]["void_reason"], "Ошибка в сумме")
        self.assertEqual(response.data["events"][0]["kind"], "payment_voided")
        again = self.as_anna.post(url, {"reason": "Ещё раз"}, format="json")
        self.assertError(again, 409, "already_voided")

    def test_database_refuses_inconsistent_totals(self):
        for changes in (
            {"paid_amount": Decimal("1000.01")},
            {"status": "paid"},
            {"status": "refunded"},
            {"paid_amount": Decimal("5")},
        ):
            with (
                self.subTest(changes=changes),
                self.assertRaises(IntegrityError),
                transaction.atomic(),
            ):
                Invoice.objects.filter(pk=self.invoice.pk).update(**changes)


class ConcurrentPaymentTests(Fixtures, TransactionTestCase):
    """Real threads on separate connections: this is what row locks are for."""

    def setUp(self):
        self.make_people()
        self.invoice = self.make_invoice(self.make_client(self.anna))

    def run_parallel(self, calls):
        barrier = threading.Barrier(len(calls))
        results = []

        def worker(kwargs):
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                _, created = services.add_payment(
                    self.anna, self.invoice.pk, paid_on=self.today, allow_similar=True, **kwargs
                )
                results.append("created" if created else "replayed")
            except BusinessError as error:
                results.append(error.code)
            finally:
                connection.close()

        threads = [threading.Thread(target=worker, args=(kwargs,)) for kwargs in calls]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=20)
        self.invoice.refresh_from_db()
        return sorted(results)

    def test_parallel_payments_cannot_exceed_the_amount(self):
        calls = [{"amount": Decimal("600"), "idempotency_key": uuid.uuid4()} for _ in range(4)]
        results = self.run_parallel(calls)
        self.assertEqual(results, ["created", "overpayment", "overpayment", "overpayment"])
        self.assertEqual(self.invoice.paid_amount, Decimal("600.00"))

    def test_parallel_double_click_creates_one_payment(self):
        key = uuid.uuid4()
        calls = [{"amount": Decimal("250"), "idempotency_key": key} for _ in range(4)]
        self.assertEqual(self.run_parallel(calls), ["created"] + ["replayed"] * 3)
        self.assertEqual(self.invoice.paid_amount, Decimal("250.00"))
