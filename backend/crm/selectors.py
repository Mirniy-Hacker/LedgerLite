"""Read side: filters, balances and receivables figures. Always starts from an
access-scoped queryset, so no figure can include someone else's money."""

import re

from django.db.models import (
    Case,
    Count,
    DecimalField,
    F,
    Func,
    Prefetch,
    Q,
    Sum,
    Value,
    When,
)
from django.db.models.functions import Coalesce
from django.utils import timezone

from accounts.models import Role, User
from crm.access import clients_for, invoices_for, payments_for
from crm.models import OPEN_STATUSES, ZERO, InvoiceEvent, InvoiceStatus, Payment

MONEY = DecimalField(max_digits=14, decimal_places=2)

# Days overdue: (code, from, to). None means "no upper bound".
AGING_BUCKETS = (
    ("not_due", None, 0),
    ("d1_30", 1, 30),
    ("d31_60", 31, 60),
    ("d61_plus", 61, None),
)


def _sum(expression, condition=None):
    return Coalesce(
        Sum(expression, filter=condition, output_field=MONEY), Value(ZERO), output_field=MONEY
    )


# --- Clients ---------------------------------------------------------------


CLIENT_ORDERING = ("name", "outstanding", "overdue", "invoices_count")


def client_list(user, *, search="", manager=None, ordering=""):
    today = timezone.localdate()
    is_open = Q(invoices__status__in=OPEN_STATUSES)
    debt = F("invoices__amount") - F("invoices__paid_amount")
    queryset = (
        clients_for(user)
        .select_related("manager")
        .annotate(
            outstanding=_sum(debt, is_open),
            overdue=_sum(debt, is_open & Q(invoices__due_on__lt=today)),
            invoices_count=Count("invoices"),
            open_invoices_count=Count("invoices", filter=is_open),
        )
    )
    if manager:
        queryset = queryset.filter(manager_id=manager)
    if search:
        matches = (
            Q(name__icontains=search)
            | Q(contact_person__icontains=search)
            | Q(phone__icontains=search)
            | Q(email__icontains=search)
        )
        if digits := _phone_digits(search):
            queryset = queryset.alias(phone_digits=PHONE_DIGITS)
            matches |= Q(phone_digits__contains=digits)
        queryset = queryset.filter(matches)
    return queryset.order_by(ordering or "name", "name", "id")


PHONE_DIGITS = Func(
    F("phone"), Value(r"\D"), Value(""), Value("g"), function="REGEXP_REPLACE"
)


def _phone_digits(search):
    """"067 555-44-33" and "+380675554433" are one number, however it was stored."""
    if not re.fullmatch(r"[\d\s()+\-.]+", search):
        return ""
    digits = re.sub(r"\D", "", search)
    return re.sub(r"^(380|0)", "", digits) if len(digits) >= 5 else ""


# --- Invoices --------------------------------------------------------------


INVOICE_ORDERING = {
    "issued_on": "issued_on",
    "due_on": "due_on",
    "amount": "amount",
    "balance": "open_balance",
    "client": "client__name",
}


def invoice_list(user, *, search="", manager=None, client=None, state="", ordering=""):
    queryset = invoices_for(user).select_related("client__manager")
    if manager:
        queryset = queryset.filter(client__manager_id=manager)
    if client:
        queryset = queryset.filter(client_id=client)
    if search:
        queryset = queryset.filter(
            Q(number__icontains=search)
            | Q(title__icontains=search)
            | Q(client__name__icontains=search)
        )
    if state == "open":
        queryset = queryset.filter(status__in=OPEN_STATUSES)
    elif state == "closed":
        queryset = queryset.exclude(status__in=OPEN_STATUSES)
    elif state == "overdue":
        queryset = queryset.filter(status__in=OPEN_STATUSES, due_on__lt=timezone.localdate())
    elif state in InvoiceStatus.values:
        queryset = queryset.filter(status=state)
    field = ordering.lstrip("-")
    if field == "balance":
        # A closed invoice owes nothing, whatever its amounts say.
        is_open = When(status__in=OPEN_STATUSES, then=F("amount") - F("paid_amount"))
        queryset = queryset.alias(
            open_balance=Case(is_open, default=Value(ZERO), output_field=MONEY)
        )
    if field:
        sign = "-" if ordering.startswith("-") else ""
        return queryset.order_by(sign + INVOICE_ORDERING[field], "-issued_on", "-id")
    return queryset.order_by("-issued_on", "-id")


def invoice_detail_queryset(user):
    return (
        invoices_for(user)
        .select_related("client__manager", "created_by")
        .prefetch_related(
            Prefetch("payments", Payment.objects.select_related("created_by", "voided_by")),
            Prefetch("events", InvoiceEvent.objects.select_related("actor")),
        )
    )


# --- Receivables -----------------------------------------------------------


def _bucket(days_overdue):
    for code, start, end in AGING_BUCKETS:
        if (start is None or days_overdue >= start) and (end is None or days_overdue <= end):
            return code
    raise AssertionError("AGING_BUCKETS must cover every value")


def debts_report(user, *, manager=None):
    """Open invoices grouped by client, plus totals for the same selection."""
    today = timezone.localdate()
    open_invoices = invoice_list(user, manager=manager, state="open").order_by("due_on", "id")
    aging = {code: {"amount": ZERO, "invoices": 0} for code, _, _ in AGING_BUCKETS}
    clients = {}
    for invoice in open_invoices:
        days = invoice.days_overdue
        bucket = aging[_bucket(days)]
        bucket["amount"] += invoice.balance
        bucket["invoices"] += 1
        row = clients.setdefault(
            invoice.client_id,
            {
                "client": invoice.client,
                "outstanding": ZERO,
                "overdue": ZERO,
                "max_days_overdue": 0,
                "invoices": [],
            },
        )
        row["outstanding"] += invoice.balance
        row["overdue"] += invoice.balance if days else ZERO
        row["max_days_overdue"] = max(row["max_days_overdue"], days)
        row["invoices"].append(invoice)

    # The most neglected debts first, then the largest.
    rows = sorted(clients.values(), key=lambda r: (-r["max_days_overdue"], -r["outstanding"]))

    received = payments_for(user).filter(
        voided_at=None, paid_on__gte=today.replace(day=1), paid_on__lte=today
    )
    if manager:
        received = received.filter(invoice__client__manager_id=manager)
    received = received.exclude(invoice__status=InvoiceStatus.REFUNDED)

    return {
        "summary": {
            "outstanding": sum((r["outstanding"] for r in rows), ZERO),
            "overdue": sum((r["overdue"] for r in rows), ZERO),
            "clients_count": len(rows),
            "overdue_clients_count": sum(1 for r in rows if r["max_days_overdue"]),
            "invoices_count": sum(len(r["invoices"]) for r in rows),
            "received_this_month": received.aggregate(total=_sum("amount"))["total"],
            "aging": [{"code": code, **values} for code, values in aging.items()],
        },
        "clients": rows,
    }


# --- People ----------------------------------------------------------------


def manager_list(user):
    """The owner picks from the whole team; a manager only ever sees themselves."""
    queryset = User.objects.filter(role=Role.MANAGER).order_by("first_name", "last_name", "id")
    return queryset if user.is_owner else queryset.filter(pk=user.pk)
