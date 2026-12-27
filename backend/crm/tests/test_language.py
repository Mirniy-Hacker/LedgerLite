import ast
import gettext
import re
import uuid

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.utils import translation
from rest_framework.test import APIClient

from crm import services
from crm.tests.base import ApiTestCase
from crm.wording import format_amount

NBSP = "\xa0"
UK, EN, RU = "uk", "en", "ru"


def in_language(language):
    return {"Accept-Language": language} if language else {}


class MessageTests(ApiTestCase):
    """The language changes the wording of a refusal and nothing else."""

    def assertMessages(self, send, code, status, expected, field=None):
        for language, message in expected.items():
            with self.subTest(language=language):
                response = send(in_language(language))
                self.assertError(response, status, code, field)
                shown = response.data["fields"][field] if field else response.data["message"]
                self.assertEqual(shown, message)

    def test_a_refusal_in_each_language(self):
        self.assertMessages(
            lambda headers: self.as_anna.get("/api/invoices/999999", headers=headers),
            "not_found",
            404,
            {
                UK: "Запис не знайдено або він недоступний.",
                EN: "The record does not exist or is not available to you.",
                RU: "Запись не найдена или недоступна.",
            },
        )

    def test_ukrainian_is_the_default(self):
        ukrainian = "Запис не знайдено або він недоступний."
        for language in (None, "uk-UA", "de", "*", "not a language!"):
            with self.subTest(language=language):
                response = self.as_anna.get("/api/invoices/999999", headers=in_language(language))
                self.assertEqual(response.data["message"], ukrainian)
                self.assertEqual(response.headers["Content-Language"], UK)

    def test_a_foreign_language_cookie_is_ignored(self):
        self.as_anna.cookies["django_language"] = EN
        response = self.as_anna.get("/api/invoices/999999", headers=in_language(RU))
        self.assertEqual(response.data["message"], "Запись не найдена или недоступна.")

    def test_amounts_follow_the_language(self):
        invoice = self.make_invoice(self.romashka, "1234.50")
        body = self.payment_body("2000.00")
        self.assertMessages(
            lambda headers: self.as_anna.post(
                f"/api/invoices/{invoice.pk}/payments", body, format="json", headers=headers
            ),
            "overpayment",
            400,
            {
                UK: f"Більше за залишок за рахунком: 1{NBSP}234,50.",
                EN: "More than the invoice balance: 1,234.50.",
                RU: f"Больше остатка по счёту: 1{NBSP}234,50.",
            },
            "amount",
        )
        for language, expected in ((UK, f"1{NBSP}234,50"), (EN, "1,234.50")):
            with translation.override(language):
                self.assertEqual(format_amount(invoice.amount), expected)

    def test_a_message_with_a_name(self):
        body = {
            "client": self.romashka.pk,
            "manager": self.boris.pk,
            "title": "Услуги",
            "amount": "10",
            "due_on": self.today.isoformat(),
            "idempotency_key": str(uuid.uuid4()),
        }
        for language in (UK, EN, RU):
            response = self.as_owner.post(
                "/api/invoices", body, format="json", headers=in_language(language)
            )
            self.assertError(response, 400, "manager_mismatch", "manager")
            self.assertIn("Anna", response.data["message"])
            self.assertNotIn("%", response.data["message"])

    def test_field_checks(self):
        cases = {
            "required": ({}, "name"),
            "blank": ({"name": ""}, "name"),
            "max_length": ({"name": "x" * 201}, "name"),
            "email": ({"name": "x", "email": "x"}, "email"),
            "phone": ({"name": "x", "phone": "x"}, "phone"),
            "unknown": ({"name": "x", "status": "paid"}, "status"),
            "number": ({"name": "x", "manager": "x"}, "manager"),
        }
        for name, (body, field) in cases.items():
            with self.subTest(name):
                self.assertSpeaksEach("/api/clients", body, field)

    def test_invoice_field_checks(self):
        for field, value in (
            ("due_on", "01.02.2026"),
            ("amount", "x"),
            ("amount", "0"),
            ("idempotency_key", "x"),
            ("sent", "x"),
            ("title", []),
        ):
            with self.subTest(field=field, value=value):
                self.assertSpeaksEach("/api/invoices", {field: value}, field)

    def assertSpeaksEach(self, url, body, field):
        shown = {}
        for language in (UK, EN, RU):
            response = self.as_anna.post(url, body, format="json", headers=in_language(language))
            self.assertError(response, 400, "invalid", field)
            shown[language] = response.data["fields"][field]
        self.assertEqual(len(set(shown.values())), 3, shown)
        self.assertRegex(shown[EN], r"^[\x00-\x7f]+$")
        # Letters that only one of the two alphabets has.
        self.assertNotRegex(shown[UK], "[ыэъё]")
        self.assertNotRegex(shown[RU], "[іїєґ]")

    def test_throttling(self):
        expected = {
            UK: r"^Забагато спроб\. Спробуйте ще раз через \d+ с\.$",
            EN: r"^Too many attempts\. Try again in \d+ seconds?\.$",
            RU: r"^Слишком много попыток\. Попробуйте снова через \d+ с\.$",
        }
        body = {"username": "anna", "password": "nope"}
        for _ in range(10):
            self.client.post("/api/auth/login", body, content_type="application/json")
        for language, pattern in expected.items():
            response = self.client.post(
                "/api/auth/login",
                body,
                content_type="application/json",
                headers=in_language(language),
            )
            self.assertError(response, 429, "throttled")
            self.assertRegex(response.data["message"], pattern)

    def test_a_missing_csrf_token(self):
        api = APIClient(enforce_csrf_checks=True)
        api.force_login(self.anna)
        self.assertMessages(
            lambda headers: api.post("/api/clients", {}, format="json", headers=headers),
            "permission_denied",
            403,
            {
                UK: "Не вдалося підтвердити запит. Оновіть сторінку та повторіть.",
                EN: "The request could not be verified. Refresh the page and try again.",
                RU: "Не удалось подтвердить запрос. Обновите страницу и повторите.",
            },
        )

    def test_admin_is_ukrainian_by_default(self):
        self.assertContains(self.client.get("/admin/login/"), 'lang="uk"')
        role = get_user_model()._meta.get_field("role")
        self.assertEqual(str(role.verbose_name), "роль")
        self.assertEqual([str(label) for _, label in role.choices], ["Менеджер", "Власник"])


class HistoryTests(ApiTestCase):
    def comments(self, language):
        url = f"/api/invoices/{self.invoice.pk}"
        events = self.as_anna.get(url, headers=in_language(language)).data["events"]
        return [event["comment"] for event in events]

    def test_an_edit_is_stored_in_russian_and_shown_translated(self):
        due_on, new_due_on = self.invoice.due_on, self.today
        self.as_anna.patch(
            f"/api/invoices/{self.invoice.pk}",
            {"title": "Новое", "amount": "2500.00", "due_on": new_due_on.isoformat()},
            format="json",
            headers=in_language(EN),
        )
        dates = f"{due_on:%d.%m.%Y} → {new_due_on:%d.%m.%Y}"
        self.assertEqual(
            self.invoice.events.first().comment,
            f"назначение обновлено; сумма: 1000.00 → 2500.00; срок оплаты: {dates}",
        )
        shown = {
            UK: f"призначення оновлено; сума: 1{NBSP}000,00 → 2{NBSP}500,00; строк оплати: {dates}",
            EN: f"description updated; amount: 1,000.00 → 2,500.00; due date: {dates}",
            RU: f"назначение обновлено; сумма: 1{NBSP}000,00 → 2{NBSP}500,00; срок оплаты: {dates}",
        }
        for language, comment in shown.items():
            with self.subTest(language=language):
                self.assertEqual(self.comments(language)[0], comment)

    def test_what_people_wrote_is_never_translated(self):
        typed = "назначение обновлено; сумма: 100.00 → 200.00"
        services.set_invoice_status(self.anna, self.invoice.pk, "awaiting", typed)
        self.assertEqual(self.comments(EN)[0], typed)

    def test_an_unknown_description_stays_as_it_is(self):
        text = "сумма: много → мало; что-то ещё; дата счёта: 01.01.2026"
        self.invoice.events.update(kind="updated", comment=text)
        self.assertEqual(self.comments(EN), ["amount: много → мало; что-то ещё; дата счёта: 01.01.2026"])


class CatalogueTests(SimpleTestCase):
    ENTRY = re.compile(r'^msgid ((?:".*"\n)+)msgstr ((?:".*"(?:\n|$))+)', re.MULTILINE)
    SLOT = re.compile(r"%\(\w+\)s|\{\w+\}")

    def entries(self, language):
        """The header entry has an empty msgid."""
        path = settings.LOCALE_PATHS[0] / language / "LC_MESSAGES" / "django.po"
        text = path.read_text(encoding="utf-8")
        self.assertNotIn("fuzzy", text)
        found = {
            "".join(map(ast.literal_eval, source.splitlines())): "".join(
                map(ast.literal_eval, target.splitlines())
            )
            for source, target in self.ENTRY.findall(text)
        }
        self.assertEqual(len(found), len(re.findall("^msgid ", text, re.MULTILINE)))
        return found

    def test_everything_is_translated_and_compiled(self):
        sources = set(self.entries(RU))
        for language in (UK, EN, RU):
            with self.subTest(language=language):
                entries = self.entries(language)
                self.assertEqual(set(entries), sources)
                path = settings.LOCALE_PATHS[0] / language / "LC_MESSAGES" / "django.mo"
                with path.open("rb") as file:
                    compiled = gettext.GNUTranslations(file)
                for source, target in entries.items():
                    self.assertTrue(target, source)
                    self.assertEqual(compiled.gettext(source), target, "run compilemessages")
                    self.assertEqual(
                        set(self.SLOT.findall(source)),
                        set(self.SLOT.findall(target)) if source else set(),
                    )
                    if language == EN:
                        self.assertNotRegex(target, "[А-Яа-яЁё]")
