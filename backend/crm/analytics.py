"""Aggregated figures for the overview. Read-only, and built only from the
access-scoped querysets, so a manager's totals never contain a colleague's money.

A refunded invoice counts nowhere: neither as issued, nor as received, nor as debt."""

from datetime import timedelta

from django.db.models import Count, F, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

from crm.access import clients_for, invoices_for, payments_for
from crm.models import OPEN_STATUSES, ZERO, InvoiceStatus
from crm.selectors import AGING_BUCKETS, _sum, manager_list

RECENT_PAYMENTS = 20
DEBT = F("amount") - F("paid_amount")
IS_OPEN = Q(status__in=OPEN_STATUSES)


def _first_month(today, months):
    """The first day of the period: `months` calendar months, the current one included."""
    index = today.year * 12 + today.month - 1 - (months - 1)
    return today.replace(year=index // 12, month=index % 12 + 1, day=1)


def _bucket_filter(start, end, today):
    condition = IS_OPEN
    if start is not None:
        condition &= Q(due_on__lte=today - timedelta(days=start))
    if end is not None:
        condition &= Q(due_on__gte=today - timedelta(days=end))
    return condition


def report(user, *, months=6, manager=None, client=None):
    today = timezone.localdate()
    since = _first_month(today, months)

    invoices = invoices_for(user)
    payments = payments_for(user).filter(voided_at=None)
    payments = payments.exclude(invoice__status=InvoiceStatus.REFUNDED)

    issued = invoices.exclude(status=InvoiceStatus.REFUNDED).filter(
        issued_on__gte=since, issued_on__lte=today
    )
    received = payments.filter(paid_on__gte=since, paid_on__lte=today)
    # The team is compared as a whole, whichever manager the rest is filtered by.
    team = None if client or not user.is_owner else _team(user, invoices, issued, received, today)

    if manager:
        invoices = invoices.filter(client__manager_id=manager)
        issued = issued.filter(client__manager_id=manager)
        received = received.filter(invoice__client__manager_id=manager)
        payments = payments.filter(invoice__client__manager_id=manager)
    if client:
        invoices = invoices.filter(client_id=client)
        issued = issued.filter(client_id=client)
        received = received.filter(invoice__client_id=client)
        payments = payments.filter(invoice__client_id=client)

    is_overdue = IS_OPEN & Q(due_on__lt=today)
    figures = {
        "since": since,
        "until": today,
        "issued": issued.aggregate(amount=_sum("amount"), count=Count("id")),
        "received": received.aggregate(amount=_sum("amount"), count=Count("id")),
        "debt": invoices.aggregate(
            outstanding=_sum(DEBT, IS_OPEN),
            invoices=Count("id", filter=IS_OPEN),
            clients=Count("client", filter=IS_OPEN, distinct=True),
            overdue=_sum(DEBT, is_overdue),
            overdue_invoices=Count("id", filter=is_overdue),
            overdue_clients=Count("client", filter=is_overdue, distinct=True),
        ),
        "months": _by_month(issued, received, since, months),
        "aging": _aging(invoices, today),
        "recent_payments": payments.select_related("invoice__client").order_by("-paid_on", "-id")[
            :RECENT_PAYMENTS
        ],
    }
    if client:
        figures["discipline"] = _discipline(received)
    # The key exists for the owner only: a manager's answer does not even hint at a team.
    return figures if team is None else {**figures, "managers": team}


def _discipline(received):
    """How a client keeps to due dates: payments made in time and the usual delay of the rest."""
    dates = received.values_list("paid_on", "invoice__due_on")
    delays = [(paid_on - due_on).days for paid_on, due_on in dates]
    late = [days for days in delays if days > 0]
    return {
        "payments": len(delays),
        "on_time": len(delays) - len(late),
        "average_delay": round(sum(late) / len(late)) if late else 0,
    }


def _by_month(issued, received, since, months):
    def totals(queryset, field):
        rows = queryset.annotate(month=TruncMonth(field)).values("month").order_by("month")
        return {row["month"]: row["total"] for row in rows.annotate(total=_sum("amount"))}

    issued, received = totals(issued, "issued_on"), totals(received, "paid_on")
    result = []
    for step in range(months):
        index = since.year * 12 + since.month - 1 + step
        month = since.replace(year=index // 12, month=index % 12 + 1)
        result.append(
            {"month": month, "issued": issued.get(month, ZERO), "received": received.get(month, ZERO)}
        )
    return result


def _aging(invoices, today):
    figures = {}
    for code, start, end in AGING_BUCKETS:
        condition = _bucket_filter(start, end, today)
        figures[f"{code}_amount"] = _sum(DEBT, condition)
        figures[f"{code}_invoices"] = Count("id", filter=condition)
    totals = invoices.aggregate(**figures)
    return [
        {
            "code": code,
            "amount": totals[f"{code}_amount"],
            "invoices": totals[f"{code}_invoices"],
        }
        for code, _, _ in AGING_BUCKETS
    ]


def _team(user, invoices, issued, received, today):
    """One row per manager, including those with nothing to show yet."""

    def by_manager(queryset, path, **figures):
        rows = queryset.order_by().values(owner=F(path)).annotate(**figures)
        return {row.pop("owner"): row for row in rows}

    issued = by_manager(issued, "client__manager_id", amount=_sum("amount"))
    received = by_manager(received, "invoice__client__manager_id", amount=_sum("amount"))
    clients = by_manager(clients_for(user), "manager_id", count=Count("id"))
    debts = by_manager(
        invoices,
        "client__manager_id",
        outstanding=_sum(DEBT, IS_OPEN),
        overdue=_sum(DEBT, IS_OPEN & Q(due_on__lt=today)),
    )
    rows = []
    for manager in manager_list(user):
        debt = debts.get(manager.pk, {})
        rows.append(
            {
                "manager": manager,
                "clients": clients.get(manager.pk, {}).get("count", 0),
                "issued": issued.get(manager.pk, {}).get("amount", ZERO),
                "received": received.get(manager.pk, {}).get("amount", ZERO),
                "outstanding": debt.get("outstanding", ZERO),
                "overdue": debt.get("overdue", ZERO),
            }
        )
    return sorted(rows, key=lambda row: (-row["received"], row["manager"].display_name))
