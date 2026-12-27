"""Who may see and do what. Every query and command starts here."""

from django.utils.translation import gettext_lazy as _

from crm.errors import Forbidden
from crm.models import Client, Invoice, Payment


def clients_for(user):
    queryset = Client.objects.all()
    return queryset if user.is_owner else queryset.filter(manager=user)


def invoices_for(user):
    queryset = Invoice.objects.all()
    return queryset if user.is_owner else queryset.filter(client__manager=user)


def payments_for(user):
    queryset = Payment.objects.all()
    return queryset if user.is_owner else queryset.filter(invoice__client__manager=user)


def require_owner(user, message=_("Это действие доступно только владельцу.")):
    if not user.is_owner:
        raise Forbidden(message)
