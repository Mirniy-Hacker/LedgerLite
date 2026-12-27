"""Demo accounts and data. Goes through crm.services, so the demo obeys the same
rules as the product; only timestamps are moved into the past afterwards."""

import os
import secrets
import uuid
from datetime import datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import Role, User
from crm import services
from crm.models import Client, Invoice, InvoiceEvent, InvoiceStatus, Payment

LOGINS = (
    # username, first name, last name, role, password variable
    ("owner", "Сергей", "Мельник", Role.OWNER, "DEMO_OWNER_PASSWORD"),
    ("manager", "Анна", "Коваленко", Role.MANAGER, "DEMO_MANAGER_PASSWORD"),
)
# Colleagues who make the owner's view realistic. They cannot sign in.
COLLEAGUES = (("oleg", "Олег", "Бондаренко"), ("iryna", "Ирина", "Шевчук"))

# manager -> [(client, contact, phone, note, [invoice])]
# invoice: (title, amount, issued days ago, due days ago, sent, [payment], refund reason)
# payment: (amount, days ago, method, note)
DATA = {
    "manager": [
        (
            "Студия «Северный свет»", "Марина Лысенко", "+380 44 000 01 11",
            "Просят присылать счета до 5 числа. Платят частями.",
            [
                ("Редизайн сайта, этап 2", "84000.00", 62, 48, True,
                 [("30000.00", 55, "transfer", "Аванс"), ("20000.00", 21, "transfer", "")], None),
                ("Поддержка сайта, ноябрь", "12500.00", 40, 26, True,
                 [("12500.00", 27, "transfer", "")], None),
                ("Поддержка сайта, декабрь", "12500.00", 10, -4, True, [], None),
            ],
        ),
        (
            "Кофейня «Зерно и Ко»", "Тарас Гнатюк", "+380 44 000 01 12", "",
            [
                ("Меню и вывеска", "18400.00", 34, 20, True,
                 [("9200.00", 30, "card", "50% предоплата")], None),
                ("Съёмка для соцсетей", "7600.00", 6, -8, True, [], None),
            ],
        ),
        (
            "ООО «Логистик Плюс»", "Игорь Савчук", "+380 44 000 01 13",
            "Бухгалтерия: оплата по вторникам и четвергам.",
            [
                ("Внедрение CRM", "156000.00", 95, 72, True,
                 [("50000.00", 88, "transfer", "Первый этап"),
                  ("40000.00", 60, "transfer", "Второй этап")], None),
                ("Обучение сотрудников", "22000.00", 18, 3, True, [], None),
            ],
        ),
        (
            "Стоматология «Белый клён»", "Ольга Дмитренко", "+380 44 000 01 14", "",
            [
                ("Онлайн-запись пациентов", "46000.00", 50, 30, True,
                 [("23000.00", 45, "transfer", "Аванс"), ("23000.00", 12, "transfer", "Остаток")],
                 None),
                ("Настройка аналитики", "9800.00", 2, -12, False, [], None),
            ],
        ),
        (
            "Мастерская «Дубок»", "Павел Романюк", "+380 44 000 01 15",
            "Предпочитает звонок, а не письмо.",
            [
                ("Каталог продукции", "15300.00", 28, 14, True,
                 [("5000.00", 25, "cash", ""), ("4000.00", 9, "cash", "")], None),
            ],
        ),
        (
            "Фитнес-клуб «Импульс»", "Екатерина Руденко", "+380 44 000 01 16", "",
            [
                ("Рекламная кампания", "38000.00", 45, 31, True,
                 [("19000.00", 42, "transfer", "Предоплата")],
                 "Клуб отменил кампанию до запуска"),
                ("Дизайн абонементов", "6400.00", 4, -10, True,
                 [("3200.00", 3, "card", "Аванс")], None),
            ],
        ),
    ],
    "oleg": [
        (
            "Агрохолдинг «Степной»", "Виктор Кравец", "+380 44 000 02 21",
            "Согласование счетов занимает до двух недель.",
            [
                ("Аудит учётной системы", "210000.00", 58, 35, True,
                 [("105000.00", 52, "transfer", "50% по договору")], None),
                ("Интеграция складского учёта", "128000.00", 12, -18, True, [], None),
            ],
        ),
        (
            "Книжный «Переплёт»", "Юлия Мороз", "+380 44 000 02 22", "",
            [
                ("Интернет-магазин, этап 1", "54000.00", 30, 16, True,
                 [("18000.00", 28, "transfer", ""), ("18000.00", 14, "transfer", "")], None),
            ],
        ),
        (
            "Автосервис «Мотор-Сити»", "Денис Панченко", "+380 44 000 02 23", "",
            [
                ("Сайт-визитка", "16500.00", 36, 22, True, [("16500.00", 24, "card", "")], None),
                ("Контекстная реклама", "11000.00", 23, 9, True, [], None),
            ],
        ),
    ],
    "iryna": [
        (
            "Гостиница «Причал»", "Наталья Ткаченко", "+380 44 000 03 31",
            "Сезонный бизнес: зимой платят с задержкой.",
            [
                ("Система бронирования", "97000.00", 110, 88, True,
                 [("30000.00", 100, "transfer", "Аванс"), ("15000.00", 70, "transfer", ""),
                  ("15000.00", 40, "transfer", "")], None),
            ],
        ),
        (
            "Школа языков «Лингва»", "Алексей Белый", "+380 44 000 03 32", "",
            [
                ("Личный кабинет ученика", "72000.00", 20, -10, True,
                 [("24000.00", 18, "transfer", "Первый платёж"),
                  ("24000.00", 5, "transfer", "Второй платёж")], None),
                ("Печать учебных материалов", "8900.00", 15, 1, True, [], None),
            ],
        ),
    ],
}


class Command(BaseCommand):
    help = "Create demo accounts and, if the database is empty, demo clients and invoices."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete ALL clients, invoices and payments first. Needs DEMO_MODE=1.",
        )

    @transaction.atomic
    def handle(self, *args, reset=False, **options):
        if reset:
            if os.environ.get("DEMO_MODE") != "1":
                raise CommandError("--reset erases all CRM data and only runs with DEMO_MODE=1")
            for model in (InvoiceEvent, Payment, Invoice, Client):
                model.objects.all().delete()
        if Client.objects.exists():
            self.stdout.write("Data already exists, nothing was seeded.")
            if os.environ.get("DEMO_MODE") == "1":
                self.create_users()
            return
        users = self.create_users()
        for username, clients in DATA.items():
            for client in clients:
                self.create_client(users[username], users["owner"], *client)
        self.stdout.write(self.style.SUCCESS(f"Seeded {Invoice.objects.count()} invoices."))

    def create_users(self):
        users = {}
        for username, first_name, last_name, role, variable in LOGINS:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={"first_name": first_name, "last_name": last_name, "role": role},
            )
            password = os.environ.get(variable)
            if created and not password:
                password = secrets.token_urlsafe(12)
                self.stdout.write(f"{username}: generated password {password}")
            if password and not user.check_password(password):
                user.set_password(password)
                user.save(update_fields=["password"])
            users[username] = user
        for username, first_name, last_name in COLLEAGUES:
            user, created = User.objects.get_or_create(
                username=username, defaults={"first_name": first_name, "last_name": last_name}
            )
            if created:
                user.set_unusable_password()
                user.save(update_fields=["password"])
            users[username] = user
        return users

    def create_client(self, manager, owner, name, contact, phone, note, invoices):
        client = services.create_client(
            manager,
            name=name,
            contact_person=contact,
            phone=phone,
            email=f"client{phone[-2:]}@example.com",
            note=note,
        )
        oldest = max(invoice[2] for invoice in invoices)
        Client.objects.filter(pk=client.pk).update(created_at=self.moment(oldest, 9))
        for invoice in invoices:
            self.create_invoice(manager, owner, client, *invoice)

    def create_invoice(
        self, manager, owner, client, title, amount, issued, due, sent, payments, refund_reason
    ):
        today = timezone.localdate()
        invoice = services.create_invoice(
            manager,
            client_id=client.pk,
            title=title,
            amount=Decimal(amount),
            issued_on=today - timedelta(days=issued),
            due_on=today - timedelta(days=due),
            sent=sent,
        )
        Invoice.objects.filter(pk=invoice.pk).update(created_at=self.moment(issued, 10))
        self.backdate(invoice, issued, 10)
        for paid, days_ago, method, note in payments:
            payment, _ = services.add_payment(
                manager,
                invoice.pk,
                amount=Decimal(paid),
                paid_on=today - timedelta(days=days_ago),
                method=method,
                note=note,
                idempotency_key=uuid.uuid4(),
            )
            Payment.objects.filter(pk=payment.pk).update(created_at=self.moment(days_ago, 14))
            self.backdate(invoice, days_ago, 14)
        if refund_reason:
            services.set_invoice_status(owner, invoice.pk, InvoiceStatus.REFUNDED, refund_reason)
            self.backdate(invoice, payments[-1][1] - 10, 16)

    @staticmethod
    def moment(days_ago, hour):
        day = timezone.localdate() - timedelta(days=days_ago)
        return timezone.make_aware(datetime.combine(day, time(hour, 15)))

    def backdate(self, invoice, days_ago, hour):
        latest = InvoiceEvent.objects.filter(invoice=invoice).order_by("-id").first()
        latest.created_at = self.moment(days_ago, hour)
        latest.save(update_fields=["created_at"])
