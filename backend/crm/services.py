"""All writes. Each function checks access, locks what it changes, applies the
rule and records history in one transaction."""

from django.db import IntegrityError, transaction
from django.db.models import Sum
from django.http import Http404
from django.utils import timezone

from accounts.models import Role, User
from crm.access import clients_for, invoices_for, payments_for, require_owner
from crm.errors import BusinessError, Conflict, Forbidden
from crm.models import (
    ZERO,
    Client,
    EventKind,
    Invoice,
    InvoiceEvent,
    InvoiceStatus,
    Payment,
    PaymentMethod,
)

MANUAL_STATUSES = (InvoiceStatus.ISSUED, InvoiceStatus.AWAITING)


# --- Helpers ---------------------------------------------------------------


def _get_or_404(queryset, pk, message="Запись не найдена или недоступна."):
    try:
        return queryset.get(pk=pk)
    except queryset.model.DoesNotExist:
        raise Http404(message) from None


def _lock_client(actor, client_id):
    return _get_or_404(clients_for(actor).select_for_update(), client_id)


def _lock_invoice(actor, invoice_id):
    """Payments, edits and refunds of one invoice are serialised by this lock."""
    queryset = invoices_for(actor).select_related("client").select_for_update(of=("self",))
    return _get_or_404(queryset, invoice_id)


def _record(invoice, kind, actor, *, from_status="", amount=None, comment=""):
    return InvoiceEvent.objects.create(
        invoice=invoice,
        kind=kind,
        actor=actor,
        from_status=from_status,
        to_status=invoice.status,
        amount=amount,
        comment=comment,
    )


def _status_from_payments(invoice):
    if invoice.paid_amount >= invoice.amount:
        return InvoiceStatus.PAID
    if invoice.paid_amount > 0:
        return InvoiceStatus.PARTIAL
    if invoice.status in MANUAL_STATUSES:
        return invoice.status
    # The last payment was voided: the invoice is waiting for money again.
    return InvoiceStatus.AWAITING


def _apply_payments(invoice):
    """Recalculate from the payments themselves instead of adding a delta."""
    total = invoice.payments.filter(voided_at=None).aggregate(total=Sum("amount"))["total"]
    invoice.paid_amount = total or ZERO
    invoice.status = _status_from_payments(invoice)
    invoice.save(update_fields=["paid_amount", "status", "updated_at"])


def _reject_if_refunded(invoice):
    if invoice.status == InvoiceStatus.REFUNDED:
        raise Conflict(
            "invoice_refunded", "По счёту оформлен возврат. Изменения и оплаты недоступны."
        )


# --- Clients ---------------------------------------------------------------


def _resolve_manager(actor, manager_id):
    """Managers always work under their own name; the owner picks someone."""
    if not actor.is_owner:
        if manager_id not in (None, actor.pk):
            raise Forbidden("Назначать другого ответственного может только владелец.")
        return actor
    if manager_id is None:
        raise BusinessError("manager_required", "Выберите ответственного.", field="manager")
    manager = User.objects.filter(pk=manager_id, role=Role.MANAGER, is_active=True).first()
    if manager is None:
        raise BusinessError("manager_invalid", "Такого менеджера нет.", field="manager")
    return manager


@transaction.atomic
def create_client(actor, *, manager_id=None, **fields):
    return Client.objects.create(manager=_resolve_manager(actor, manager_id), **fields)


@transaction.atomic
def update_client(actor, client_id, *, manager_id=None, **fields):
    client = _lock_client(actor, client_id)
    for name, value in fields.items():
        setattr(client, name, value)
    if manager_id is not None and manager_id != client.manager_id:
        previous = client.manager
        client.manager = _resolve_manager(actor, manager_id)
        comment = f"{previous.display_name} → {client.manager.display_name}"
        # Invoices follow their client; each one keeps a trace of the handover.
        for invoice in client.invoices.all():
            _record(
                invoice,
                EventKind.MANAGER_CHANGED,
                actor,
                from_status=invoice.status,
                comment=comment,
            )
    client.save()
    return client


# --- Invoices --------------------------------------------------------------


def _check_dates(issued_on, due_on):
    if due_on < issued_on:
        raise BusinessError(
            "due_before_issue", "Срок оплаты не может быть раньше даты счёта.", field="due_on"
        )


@transaction.atomic
def create_invoice(
    actor,
    *,
    client_id,
    title,
    amount,
    due_on,
    issued_on=None,
    manager_id=None,
    sent=False,
    idempotency_key=None,
):
    """Returns the existing invoice when the same request is retried."""
    try:
        client = _lock_client(actor, client_id)
    except Http404:
        raise BusinessError("client_invalid", "Клиент не найден.", field="client") from None
    if manager_id is not None and manager_id != client.manager_id:
        raise BusinessError(
            "manager_mismatch",
            f"Клиента ведёт {client.manager.display_name}. "
            "Чтобы сменить ответственного, передайте клиента другому менеджеру.",
            field="manager",
        )
    issued_on = issued_on or timezone.localdate()
    _check_dates(issued_on, due_on)
    if idempotency_key:
        existing = Invoice.objects.filter(idempotency_key=idempotency_key).first()
        if existing:
            stored = (existing.title, existing.amount, existing.issued_on, existing.due_on)
            same = stored == (title, amount, issued_on, due_on)
            if same and existing.client_id == client.pk:
                return existing
            raise Conflict(
                "idempotency_conflict", "Счёт уже создан с другими данными. Обновите страницу."
            )
    try:
        with transaction.atomic():
            invoice = Invoice.objects.create(
                client=client,
                title=title,
                amount=amount,
                issued_on=issued_on,
                due_on=due_on,
                status=InvoiceStatus.AWAITING if sent else InvoiceStatus.ISSUED,
                idempotency_key=idempotency_key,
                created_by=actor,
            )
    except IntegrityError:
        # The same key was used for another client at the same moment.
        raise Conflict("idempotency_conflict", "Эта операция уже выполнена.") from None
    invoice.number = f"{issued_on.year}-{invoice.pk:04d}"
    invoice.save(update_fields=["number"])
    _record(invoice, EventKind.CREATED, actor, amount=amount)
    return invoice


@transaction.atomic
def update_invoice(actor, invoice_id, **fields):
    invoice = _lock_invoice(actor, invoice_id)
    _reject_if_refunded(invoice)
    changes = []
    for name, value in fields.items():
        previous = getattr(invoice, name)
        if previous != value:
            label = {
                "title": "назначение",
                "amount": "сумма",
                "issued_on": "дата счёта",
                "due_on": "срок оплаты",
            }[name]
            if name == "title":
                changes.append(f"{label} обновлено")
            else:
                old, new = (
                    v.strftime("%d.%m.%Y") if hasattr(v, "strftime") else str(v)
                    for v in (previous, value)
                )
                changes.append(f"{label}: {old} → {new}")
            setattr(invoice, name, value)
    if not changes:
        return invoice
    _check_dates(invoice.issued_on, invoice.due_on)
    if invoice.amount < invoice.paid_amount:
        raise BusinessError(
            "amount_below_paid",
            f"Сумма не может быть меньше уже оплаченной: {invoice.paid_amount}.",
            field="amount",
        )
    from_status = invoice.status
    invoice.status = _status_from_payments(invoice)
    invoice.save()
    _record(
        invoice, EventKind.UPDATED, actor, from_status=from_status, comment="; ".join(changes)
    )
    return invoice


@transaction.atomic
def set_invoice_status(actor, invoice_id, status, comment=""):
    """The only manual way to change a status.

    Issued/awaiting may be toggled until the first payment, refunded is for the
    owner, and partial/paid always follow from the payments.
    """
    # Role first: a manager gets a refusal whatever the invoice or its state.
    if status == InvoiceStatus.REFUNDED:
        require_owner(actor, "Оформить возврат может только владелец.")
    invoice = _lock_invoice(actor, invoice_id)
    if status == invoice.status:
        return invoice
    if status in (InvoiceStatus.PARTIAL, InvoiceStatus.PAID):
        raise BusinessError(
            "status_automatic",
            "Этот статус ставится автоматически по внесённым оплатам.",
            field="status",
        )
    if status == InvoiceStatus.REFUNDED:
        return _refund(actor, invoice, comment)
    _reject_if_refunded(invoice)
    if invoice.paid_amount > 0:
        raise Conflict("status_automatic", "По счёту есть оплаты: статус ведётся автоматически.")
    from_status, invoice.status = invoice.status, status
    invoice.save(update_fields=["status", "updated_at"])
    _record(invoice, EventKind.STATUS_CHANGED, actor, from_status=from_status, comment=comment)
    return invoice


def _refund(actor, invoice, comment):
    """Accounting status only: no money moves and payments stay in the history."""
    if invoice.paid_amount <= 0:
        raise Conflict("nothing_to_refund", "По счёту нет оплат, возвращать нечего.")
    if not comment:
        raise BusinessError("reason_required", "Укажите причину возврата.", field="comment")
    from_status, invoice.status = invoice.status, InvoiceStatus.REFUNDED
    invoice.save(update_fields=["status", "updated_at"])
    _record(
        invoice,
        EventKind.REFUNDED,
        actor,
        from_status=from_status,
        amount=invoice.paid_amount,
        comment=comment,
    )
    return invoice


@transaction.atomic
def cancel_refund(actor, invoice_id, comment=""):
    require_owner(actor, "Отменить возврат может только владелец.")
    invoice = _lock_invoice(actor, invoice_id)
    if invoice.status != InvoiceStatus.REFUNDED:
        raise Conflict("not_refunded", "По счёту нет оформленного возврата.")
    _apply_payments(invoice)
    _record(
        invoice,
        EventKind.REFUND_CANCELLED,
        actor,
        from_status=InvoiceStatus.REFUNDED,
        comment=comment,
    )
    return invoice


# --- Payments --------------------------------------------------------------


def _replayed_payment(invoice, key, amount, paid_on, method, note):
    """Return the payment already stored under this key, if any."""
    existing = Payment.objects.filter(idempotency_key=key).first()
    if existing is None:
        return None
    same = (existing.invoice_id, existing.amount, existing.paid_on, existing.method, existing.note)
    if same != (invoice.pk, amount, paid_on, method, note):
        raise Conflict(
            "idempotency_conflict", "Эта операция уже выполнена с другими данными. Обновите страницу."
        )
    return existing


@transaction.atomic
def add_payment(
    actor,
    invoice_id,
    *,
    amount,
    paid_on,
    idempotency_key,
    method=PaymentMethod.TRANSFER,
    note="",
    allow_similar=False,
):
    """Returns (payment, created). created is False for a retried request."""
    invoice = _lock_invoice(actor, invoice_id)
    # Before any other check: a retry must succeed even if the invoice is paid now.
    replayed = _replayed_payment(invoice, idempotency_key, amount, paid_on, method, note)
    if replayed:
        return replayed, False

    _reject_if_refunded(invoice)
    if amount <= 0:
        raise BusinessError("amount_invalid", "Сумма должна быть больше нуля.", field="amount")
    if paid_on > timezone.localdate():
        raise BusinessError("date_in_future", "Дата оплаты ещё не наступила.", field="paid_on")
    if invoice.balance <= 0:
        raise Conflict("already_paid", "Счёт уже полностью оплачен.")
    if amount > invoice.balance:
        raise BusinessError(
            "overpayment", f"Больше остатка по счёту: {invoice.balance}.", field="amount"
        )
    if not allow_similar and invoice.payments.filter(
        voided_at=None, amount=amount, paid_on=paid_on
    ).exists():
        raise Conflict(
            "similar_payment", "Оплата на такую же сумму и дату уже внесена. Внести ещё одну?"
        )

    from_status = invoice.status
    try:
        with transaction.atomic():
            payment = Payment.objects.create(
                invoice=invoice,
                amount=amount,
                paid_on=paid_on,
                method=method,
                note=note,
                idempotency_key=idempotency_key,
                created_by=actor,
            )
    except IntegrityError:
        # The same key was used for another invoice at the same moment.
        raise Conflict("idempotency_conflict", "Эта операция уже выполнена.") from None
    _apply_payments(invoice)
    _record(
        invoice,
        EventKind.PAYMENT_ADDED,
        actor,
        from_status=from_status,
        amount=amount,
        comment=note,
    )
    return payment, True


@transaction.atomic
def void_payment(actor, payment_id, reason):
    payment = _get_or_404(payments_for(actor), payment_id)
    invoice = _lock_invoice(actor, payment.invoice_id)
    payment.refresh_from_db()  # it may have changed while we waited for the lock
    _reject_if_refunded(invoice)
    if payment.is_voided:
        raise Conflict("already_voided", "Эта оплата уже аннулирована.")
    if not reason:
        raise BusinessError("reason_required", "Укажите причину.", field="reason")
    payment.voided_at = timezone.now()
    payment.voided_by = actor
    payment.void_reason = reason
    payment.save(update_fields=["voided_at", "voided_by", "void_reason"])
    from_status = invoice.status
    _apply_payments(invoice)
    _record(
        invoice,
        EventKind.PAYMENT_VOIDED,
        actor,
        from_status=from_status,
        amount=payment.amount,
        comment=reason,
    )
    return payment
