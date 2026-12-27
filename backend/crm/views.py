"""HTTP layer only: parse input, call a service or selector, serialise."""

from rest_framework import serializers, status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import ManagerSerializer
from crm import analytics, selectors, services
from crm.models import InvoiceStatus
from crm.pagination import PageNumberPagination
from crm.serializers import (
    AnalyticsOutput,
    ClientInput,
    ClientOutput,
    CommentInput,
    DebtsOutput,
    InvoiceDetailOutput,
    InvoiceInput,
    InvoiceOutput,
    InvoiceUpdate,
    PaymentInput,
    StatusInput,
    VoidInput,
)


class ListFilters(serializers.Serializer):
    search = serializers.CharField(required=False, allow_blank=True, default="", max_length=100)
    manager = serializers.IntegerField(required=False, allow_null=True, default=None)


def ordering_field(names):
    choices = ["", *names, *(f"-{name}" for name in names)]
    return serializers.ChoiceField(choices=choices, required=False, default="")


class ClientFilters(ListFilters):
    ordering = ordering_field(selectors.CLIENT_ORDERING)


class InvoiceFilters(ListFilters):
    ordering = ordering_field(selectors.INVOICE_ORDERING)
    client = serializers.IntegerField(required=False, allow_null=True, default=None)
    state = serializers.ChoiceField(
        choices=["", "open", "closed", "overdue", *InvoiceStatus.values], required=False, default=""
    )


class DebtFilters(serializers.Serializer):
    manager = serializers.IntegerField(required=False, allow_null=True, default=None)


class AnalyticsFilters(DebtFilters):
    client = serializers.IntegerField(required=False, allow_null=True, default=None)
    months = serializers.ChoiceField(choices=[3, 6, 12], required=False, default=6)


def parse(serializer_class, data, **kwargs):
    serializer = serializer_class(data=data, **kwargs)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def paginated(request, view, queryset, serializer_class):
    paginator = PageNumberPagination()
    page = paginator.paginate_queryset(queryset, request, view=view)
    return paginator.get_paginated_response(serializer_class(page, many=True).data)


def client_response(user, pk, status_code=status.HTTP_200_OK):
    client = get_object_or_404(selectors.client_list(user), pk=pk)
    return Response(ClientOutput(client).data, status=status_code)


def invoice_response(user, pk, status_code=status.HTTP_200_OK):
    invoice = get_object_or_404(selectors.invoice_detail_queryset(user), pk=pk)
    return Response(InvoiceDetailOutput(invoice).data, status=status_code)


class ManagersView(APIView):
    def get(self, request):
        return Response(ManagerSerializer(selectors.manager_list(request.user), many=True).data)


class ClientsView(APIView):
    def get(self, request):
        filters = parse(ClientFilters, request.query_params)
        return paginated(
            request, self, selectors.client_list(request.user, **filters), ClientOutput
        )

    def post(self, request):
        client = services.create_client(request.user, **parse(ClientInput, request.data))
        return client_response(request.user, client.pk, status.HTTP_201_CREATED)


class ClientView(APIView):
    def get(self, request, pk):
        return client_response(request.user, pk)

    def patch(self, request, pk):
        data = parse(ClientInput, request.data, partial=True)
        services.update_client(request.user, pk, **data)
        return client_response(request.user, pk)


class InvoicesView(APIView):
    def get(self, request):
        filters = parse(InvoiceFilters, request.query_params)
        return paginated(
            request, self, selectors.invoice_list(request.user, **filters), InvoiceOutput
        )

    def post(self, request):
        invoice = services.create_invoice(request.user, **parse(InvoiceInput, request.data))
        return invoice_response(request.user, invoice.pk, status.HTTP_201_CREATED)


class InvoiceView(APIView):
    def get(self, request, pk):
        return invoice_response(request.user, pk)

    def patch(self, request, pk):
        services.update_invoice(request.user, pk, **parse(InvoiceUpdate, request.data))
        return invoice_response(request.user, pk)


class InvoiceStatusView(APIView):
    def post(self, request, pk):
        data = parse(StatusInput, request.data)
        services.set_invoice_status(request.user, pk, data["status"], data["comment"])
        return invoice_response(request.user, pk)


class CancelRefundView(APIView):
    def post(self, request, pk):
        data = parse(CommentInput, request.data)
        services.cancel_refund(request.user, pk, data["comment"])
        return invoice_response(request.user, pk)


class InvoicePaymentsView(APIView):
    def post(self, request, pk):
        _, created = services.add_payment(request.user, pk, **parse(PaymentInput, request.data))
        code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return invoice_response(request.user, pk, code)


class VoidPaymentView(APIView):
    def post(self, request, pk):
        data = parse(VoidInput, request.data)
        payment = services.void_payment(request.user, pk, data["reason"])
        return invoice_response(request.user, payment.invoice_id)


class DebtsView(APIView):
    def get(self, request):
        filters = parse(DebtFilters, request.query_params)
        return Response(DebtsOutput(selectors.debts_report(request.user, **filters)).data)


class AnalyticsView(APIView):
    def get(self, request):
        filters = parse(AnalyticsFilters, request.query_params)
        return Response(AnalyticsOutput(analytics.report(request.user, **filters)).data)
