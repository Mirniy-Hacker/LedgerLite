from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import User

PASSWORD = "correct horse battery"


class LoginTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("anna", password=PASSWORD, first_name="Анна")
        self.api = APIClient(enforce_csrf_checks=True)

    def login(self, password=PASSWORD, **headers):
        body = {"username": "anna", "password": password}
        return self.api.post("/api/auth/login", body, format="json", headers=headers)

    def csrf(self):
        self.api.get("/api/auth/session")
        return {"X-CSRFToken": self.api.cookies["csrftoken"].value}

    def test_session_flow(self):
        self.assertIsNone(self.api.get("/api/auth/session").data["user"])
        self.assertEqual(self.api.get("/api/invoices").status_code, 401)
        self.assertEqual(self.login(**self.csrf()).data["user"]["role"], "manager")
        self.assertEqual(self.api.get("/api/invoices").status_code, 200)
        self.assertEqual(self.api.post("/api/auth/logout", headers=self.csrf()).status_code, 204)
        self.assertEqual(self.api.get("/api/invoices").status_code, 401)

    def test_csrf_is_enforced(self):
        self.assertEqual(self.login().status_code, 403)
        self.login(**self.csrf())
        response = self.api.post("/api/clients", {"name": "x"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_wrong_password_and_inactive_user_look_the_same(self):
        wrong = self.login("nope", **self.csrf())
        User.objects.update(is_active=False)
        inactive = self.login(**self.csrf())
        self.assertEqual(wrong.status_code, 400)
        self.assertEqual(wrong.data, inactive.data)

    def test_guessing_is_throttled(self):
        headers = self.csrf()
        codes = [self.login("nope", **headers).status_code for _ in range(11)]
        self.assertEqual(codes, [400] * 10 + [429])

    def test_admin_login_shares_the_limit(self):
        body = {"username": "anna", "password": "nope"}
        codes = [self.client.post("/admin/login/", body).status_code for _ in range(11)]
        self.assertEqual(codes, [200] * 10 + [429])
        self.assertEqual(self.login(**self.csrf()).status_code, 429)

    @override_settings(DEBUG=False)
    def test_security_headers(self):
        response = self.api.get("/api/auth/session")
        self.assertIn("frame-ancestors 'none'", response.headers["Content-Security-Policy"])
        self.assertEqual(response.headers["Cache-Control"], "no-store")
