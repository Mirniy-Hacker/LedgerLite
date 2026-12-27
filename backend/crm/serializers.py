from decimal import Decimal

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from accounts.serializers import ManagerSerializer
from crm.models import (
    Client,
    EventKind,
    Invoice,
    InvoiceEvent,
    InvoiceStatus,
    Payment,
    PaymentMethod,
)
from crm.wording import localize_changes


class StrictSerializer(serializers.Serializer):
    """Refuses unknown fields: a request such as PATCH {"status": "refunded"}
    must fail loudly instead of being silently ignored."""

    def to_internal_value(self, data):
        if isinstance(data, dict):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {name: _("Это поле нельзя изменить.") for name in sorted(unknown)}
                )
        return super().to_internal_value(data)


def money_field(**kwargs):
    return serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0.01"), **kwargs
    )


# --- Input -----------------------------------------------------------------


class ClientInput(StrictSerializer):
    name = serializers.CharField(max_length=200)
    contact_person = serializers.CharField(max_length=200, required=False, allow_blank=True)
    phone = serializers.RegexField(
        r"^[\d\s()+\-.]*$",
        max_length=40,
        required=False,
        allow_blank=True,
        error_messages={"invalid": _("Телефон может содержать только цифры и знаки + ( ) -")},
    )
    email = serializers.EmailField(required=False, allow_blank=True)
    note = serializers.CharField(max_length=2000, required=False, allow_blank=True)
    manager = serializers.IntegerField(source="manager_id", required=False, allow_null=True)


class InvoiceInput(StrictSerializer):
    client = serializers.IntegerField(source="client_id")
    manager = serializers.IntegerField(source="manager_id", required=False, allow_null=True)
    title = serializers.CharField(max_length=200)
    amount = money_field()
    issued_on = serializers.DateField(required=False)
    due_on = serializers.DateField()
    sent = serializers.BooleanField(required=False, default=False)
    idempotency_key = serializers.UUIDField()


class InvoiceUpdate(StrictSerializer):
    title = serializers.CharField(max_length=200, required=False)
    amount = money_field(required=False)
    issued_on = serializers.DateField(required=False)
    due_on = serializers.DateField(required=False)


class StatusInput(StrictSerializer):
    status = serializers.ChoiceField(choices=InvoiceStatus.choices)
    comment = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class CommentInput(StrictSerializer):
    comment = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class PaymentInput(StrictSerializer):
    amount = money_field()
    paid_on = serializers.DateField()
    method = serializers.ChoiceField(choices=PaymentMethod.choices, default=PaymentMethod.TRANSFER)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    idempotency_key = serializers.UUIDField()
    allow_similar = serializers.BooleanField(required=False, default=False)


class VoidInput(StrictSerializer):
    reason = serializers.CharField(max_length=500)


# --- Output ----------------------------------------------------------------


class ClientOutput(serializers.ModelSerializer):
    manager = ManagerSerializer()
    outstanding = serializers.DecimalField(max_digits=14, decimal_places=2)
    overdue = serializers.DecimalField(max_digits=14, decimal_places=2)
    invoices_count = serializers.IntegerField()
    open_invoices_count = serializers.IntegerField()

    class Meta:
        model = Client
        fields = (
            "id",
            "name",
            "contact_person",
            "phone",
            "email",
            "note",
            "manager",
            "outstanding",
            "overdue",
            "invoices_count",
            "open_invoices_count",
            "created_at",
        )


class ClientBrief(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ("id", "name", "contact_person", "phone")


class InvoiceOutput(serializers.ModelSerializer):
    client = ClientBrief()
    manager = ManagerSerializer(source="client.manager")
    balance = serializers.DecimalField(max_digits=12, decimal_places=2)
    days_overdue = serializers.IntegerField()

    class Meta:
        model = Invoice
        fields = (
            "id",
            "number",
            "title",
            "client",
            "manager",
            "amount",
            "paid_amount",
            "balance",
            "status",
            "issued_on",
            "due_on",
            "days_overdue",
        )


class PaymentOutput(serializers.ModelSerializer):
    created_by = serializers.CharField(source="created_by.display_name")
    voided_by = serializers.CharField(source="voided_by.display_name", default=None)

    class Meta:
        model = Payment
        fields = (
            "id",
            "amount",
            "paid_on",
            "method",
            "note",
            "created_by",
            "created_at",
            "voided_at",
            "voided_by",
            "void_reason",
        )


class EventOutput(serializers.ModelSerializer):
    actor = serializers.CharField(source="actor.display_name")
    comment = serializers.SerializerMethodField()

    class Meta:
        model = InvoiceEvent
        fields = (
            "id",
            "kind",
            "actor",
            "from_status",
            "to_status",
            "amount",
            "comment",
            "created_at",
        )

    def get_comment(self, event):
        # Every other comment was typed by a person or consists of names.
        if event.kind == EventKind.UPDATED:
            return localize_changes(event.comment)
        return event.comment


class InvoiceDetailOutput(InvoiceOutput):
    payments = PaymentOutput(many=True)
    events = EventOutput(many=True)

    class Meta(InvoiceOutput.Meta):
        fields = (*InvoiceOutput.Meta.fields, "created_at", "payments", "events")


class DebtRowOutput(serializers.Serializer):
    client = ClientBrief()
    manager = ManagerSerializer(source="client.manager")
    outstanding = serializers.DecimalField(max_digits=14, decimal_places=2)
    overdue = serializers.DecimalField(max_digits=14, decimal_places=2)
    max_days_overdue = serializers.IntegerField()
    invoices = InvoiceOutput(many=True)


class AgingOutput(serializers.Serializer):
    code = serializers.CharField()
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    invoices = serializers.IntegerField()


class DebtSummaryOutput(serializers.Serializer):
    outstanding = serializers.DecimalField(max_digits=14, decimal_places=2)
    overdue = serializers.DecimalField(max_digits=14, decimal_places=2)
    received_this_month = serializers.DecimalField(max_digits=14, decimal_places=2)
    clients_count = serializers.IntegerField()
    overdue_clients_count = serializers.IntegerField()
    invoices_count = serializers.IntegerField()
    aging = AgingOutput(many=True)


class DebtsOutput(serializers.Serializer):
    summary = DebtSummaryOutput()
    clients = DebtRowOutput(many=True)


# --- Analytics -------------------------------------------------------------


def total_field():
    return serializers.DecimalField(max_digits=14, decimal_places=2)


class PeriodTotalOutput(serializers.Serializer):
    amount = total_field()
    count = serializers.IntegerField()


class DebtTotalsOutput(serializers.Serializer):
    outstanding = total_field()
    invoices = serializers.IntegerField()
    clients = serializers.IntegerField()
    overdue = total_field()
    overdue_invoices = serializers.IntegerField()
    overdue_clients = serializers.IntegerField()


class MonthOutput(serializers.Serializer):
    month = serializers.DateField()
    issued = total_field()
    received = total_field()


class TeamRowOutput(serializers.Serializer):
    manager = ManagerSerializer()
    clients = serializers.IntegerField()
    issued = total_field()
    received = total_field()
    outstanding = total_field()
    overdue = total_field()


class RecentPaymentOutput(serializers.ModelSerializer):
    invoice = serializers.IntegerField(source="invoice_id")
    number = serializers.CharField(source="invoice.number")
    client = serializers.CharField(source="invoice.client.name")

    class Meta:
        model = Payment
        fields = ("id", "amount", "paid_on", "method", "invoice", "number", "client")


class DisciplineOutput(serializers.Serializer):
    payments = serializers.IntegerField()
    on_time = serializers.IntegerField()
    average_delay = serializers.IntegerField()


class AnalyticsOutput(serializers.Serializer):
    since = serializers.DateField()
    until = serializers.DateField()
    issued = PeriodTotalOutput()
    received = PeriodTotalOutput()
    debt = DebtTotalsOutput()
    months = MonthOutput(many=True)
    aging = AgingOutput(many=True)
    managers = TeamRowOutput(many=True, required=False)
    discipline = DisciplineOutput(required=False)
    recent_payments = RecentPaymentOutput(many=True)
