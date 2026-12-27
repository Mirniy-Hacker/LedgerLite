import uuid
from datetime import timedelta

from accounts.models import Role
from crm.models import Client, Invoice, InvoiceEvent
from crm.tests.base import ApiTestCase, api_for, make_user


class ManagerIsolationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.payment_id = self.pay(self.as_anna, self.invoice, "100.00").data["payments"][0]["id"]

    def test_lists_and_totals_show_only_own_data(self):
        for path in ("/api/clients", "/api/invoices"):
            self.assertEqual(self.as_anna.get(path).data["count"], 1)
            self.assertEqual(self.as_boris.get(path).data["count"], 0)
            self.assertEqual(self.as_owner.get(path).data["count"], 1)
        debts = self.as_boris.get("/api/debts").data
        self.assertEqual(debts["clients"], [])
        self.assertEqual(debts["summary"]["outstanding"], "0.00")
        self.assertEqual(debts["summary"]["received_this_month"], "0.00")

    def test_manager_filter_cannot_widen_access(self):
        for path in ("/api/clients", "/api/invoices"):
            response = self.as_boris.get(path, {"manager": self.anna.pk})
            self.assertEqual(response.data["count"], 0)
        response = self.as_boris.get("/api/debts", {"manager": self.anna.pk})
        self.assertEqual(response.data["summary"]["invoices_count"], 0)
        response = self.as_boris.get("/api/invoices", {"client": self.romashka.pk})
        self.assertEqual(response.data["count"], 0)

    def test_foreign_records_look_nonexistent(self):
        today = self.today.isoformat()
        invoice, client = f"/api/invoices/{self.invoice.pk}", f"/api/clients/{self.romashka.pk}"
        attempts = [
            ("get", client, None),
            ("patch", client, {"name": "Взлом"}),
            ("get", invoice, None),
            ("patch", invoice, {"amount": "1.00"}),
            ("post", f"{invoice}/status", {"status": "awaiting"}),
            ("post", f"{invoice}/payments", self.payment_body("1.00")),
            ("post", f"/api/payments/{self.payment_id}/void", {"reason": "x"}),
        ]
        for method, path, body in attempts:
            with self.subTest(method=method, path=path):
                response = getattr(self.as_boris, method)(path, body, format="json")
                self.assertError(response, 404, "not_found")
        body = {
            "client": self.romashka.pk,
            "title": "x",
            "amount": "5",
            "due_on": today,
            "idempotency_key": str(uuid.uuid4()),
        }
        response = self.as_boris.post("/api/invoices", body, format="json")
        self.assertError(response, 400, "client_invalid", "client")
        self.assertEqual(Invoice.objects.count(), 1)

    def test_manager_cannot_assign_someone_else(self):
        body = {"name": "Новый", "manager": self.boris.pk}
        self.assertError(self.as_anna.post("/api/clients", body, format="json"), 403, "forbidden")
        response = self.as_anna.patch(
            f"/api/clients/{self.romashka.pk}", {"manager": self.boris.pk}, format="json"
        )
        self.assertError(response, 403, "forbidden")
        created = self.as_anna.post("/api/clients", {"name": "Новый"}, format="json")
        self.assertEqual(created.data["manager"]["id"], self.anna.pk)

    def test_manager_sees_only_themselves_in_team(self):
        self.assertEqual([m["id"] for m in self.as_anna.get("/api/managers").data], [self.anna.pk])
        self.assertEqual(len(self.as_owner.get("/api/managers").data), 2)

    def test_handover_moves_the_client_with_invoices_and_history(self):
        response = self.as_owner.patch(
            f"/api/clients/{self.romashka.pk}", {"manager": self.boris.pk}, format="json"
        )
        self.assertEqual(response.data["manager"]["id"], self.boris.pk)
        self.assertEqual(self.as_anna.get("/api/invoices").data["count"], 0)
        invoice = self.as_boris.get(f"/api/invoices/{self.invoice.pk}").data
        self.assertEqual(invoice["manager"]["id"], self.boris.pk)
        self.assertEqual(invoice["events"][0]["kind"], "manager_changed")

    def test_owner_must_choose_a_real_manager(self):
        response = self.as_owner.post("/api/clients", {"name": "Без менеджера"}, format="json")
        self.assertError(response, 400, "manager_required", "manager")
        inactive = make_user("gone", is_active=False)
        for bad in (self.owner.pk, inactive.pk, 10**6):
            response = self.as_owner.post(
                "/api/clients", {"name": "x", "manager": bad}, format="json"
            )
            self.assertError(response, 400, "manager_invalid", "manager")
        self.assertEqual(Client.objects.count(), 1)

    def test_owner_cannot_invoice_under_another_manager(self):
        body = {
            "client": self.romashka.pk,
            "manager": self.boris.pk,
            "title": "Услуги",
            "amount": "10",
            "due_on": (self.today + timedelta(days=5)).isoformat(),
            "idempotency_key": str(uuid.uuid4()),
        }
        response = self.as_owner.post("/api/invoices", body, format="json")
        self.assertError(response, 400, "manager_mismatch", "manager")
        body["manager"] = self.anna.pk
        self.assertEqual(self.as_owner.post("/api/invoices", body, format="json").status_code, 201)


class RefundTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.url = f"/api/invoices/{self.invoice.pk}"
        self.pay(self.as_anna, self.invoice, "400.00")

    def refund(self, api, comment="Клиент отказался"):
        body = {"status": "refunded", "comment": comment}
        return api.post(f"{self.url}/status", body, format="json")

    def test_manager_cannot_refund_by_any_route(self):
        self.assertError(self.refund(self.as_anna), 403, "forbidden")
        self.assertError(self.refund(self.as_boris), 403, "forbidden")
        response = self.as_anna.patch(self.url, {"status": "refunded"}, format="json")
        self.assertError(response, 400, "invalid", "status")
        body = {
            "client": self.romashka.pk,
            "title": "x",
            "amount": "5",
            "due_on": self.today.isoformat(),
            "status": "refunded",
        }
        response = self.as_anna.post("/api/invoices", body, format="json")
        self.assertError(response, 400, "invalid", "status")
        self.invoice.refresh_from_db()
        self.assertEqual(self.invoice.status, "partial")
        self.assertFalse(InvoiceEvent.objects.filter(kind="refunded").exists())

    def test_owner_refund_closes_the_debt_and_keeps_payments(self):
        self.assertError(self.refund(self.as_owner, ""), 400, "reason_required", "comment")
        response = self.refund(self.as_owner)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "refunded")
        self.assertEqual(response.data["balance"], "0.00")
        self.assertEqual(response.data["paid_amount"], "400.00")
        self.assertEqual(len(response.data["payments"]), 1)
        event = response.data["events"][0]
        self.assertEqual((event["kind"], event["amount"]), ("refunded", "400.00"))
        self.assertEqual(self.as_owner.get("/api/debts").data["clients"], [])

    def test_refunded_invoice_is_frozen(self):
        payment_id = self.as_owner.get(self.url).data["payments"][0]["id"]
        self.refund(self.as_owner)
        void = f"/api/payments/{payment_id}/void"
        for response in (
            self.pay(self.as_owner, self.invoice, "10.00"),
            self.as_owner.patch(self.url, {"amount": "500.00"}, format="json"),
            self.as_owner.post(f"{self.url}/status", {"status": "awaiting"}, format="json"),
            self.as_owner.post(void, {"reason": "x"}, format="json"),
        ):
            self.assertError(response, 409, "invoice_refunded")

    def test_only_owner_can_cancel_a_refund(self):
        self.refund(self.as_owner)
        cancel = f"{self.url}/cancel-refund"
        self.assertError(self.as_anna.post(cancel, {}, format="json"), 403, "forbidden")
        response = self.as_owner.post(cancel, {}, format="json")
        self.assertEqual((response.data["status"], response.data["balance"]), ("partial", "600.00"))
        self.assertError(self.as_owner.post(cancel, {}, format="json"), 409, "not_refunded")

    def test_nothing_to_refund_without_payments(self):
        unpaid = self.make_invoice(self.romashka)
        response = self.as_owner.post(
            f"/api/invoices/{unpaid.pk}/status",
            {"status": "refunded", "comment": "x"},
            format="json",
        )
        self.assertError(response, 409, "nothing_to_refund")


class SuperuserRoleTests(ApiTestCase):
    def test_role_decides_not_staff_flag(self):
        staff = make_user("staff", Role.MANAGER, is_staff=True, is_superuser=True)
        self.assertEqual(api_for(staff).get("/api/invoices").data["count"], 0)
