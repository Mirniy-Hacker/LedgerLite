"""One error shape for the whole API: {code, message, fields}."""

from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.utils.translation import gettext as _
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler


class BusinessError(Exception):
    """A rule was violated. The message is written for the person using the app."""

    def __init__(self, code, message, *, field=None, status_code=status.HTTP_400_BAD_REQUEST):
        message = str(message)  # a lazy translation is fixed in the current language
        super().__init__(message)
        self.code = code
        self.message = message
        self.field = field
        self.status_code = status_code


class Forbidden(BusinessError):
    def __init__(self, message):
        super().__init__("forbidden", message, status_code=status.HTTP_403_FORBIDDEN)


class Conflict(BusinessError):
    def __init__(self, code, message, *, field=None):
        super().__init__(code, message, field=field, status_code=status.HTTP_409_CONFLICT)


def _first_message(value):
    while isinstance(value, (list, dict)) and value:
        value = value[0] if isinstance(value, list) else next(iter(value.values()))
    return str(value) if value else _("Некорректное значение.")


def api_exception_handler(exc, context):
    if isinstance(exc, BusinessError):
        fields = {exc.field: exc.message} if exc.field else {}
        body = {"code": exc.code, "message": exc.message, "fields": fields}
        return Response(body, status=exc.status_code)

    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, exceptions.ValidationError):
        detail = exc.detail if isinstance(exc.detail, dict) else {"non_field_errors": exc.detail}
        fields = {key: _first_message(value) for key, value in detail.items()}
        general = fields.pop("non_field_errors", None)
        message = general or _("Проверьте заполнение полей.")
        response.data = {"code": "invalid", "message": message, "fields": fields}
        return response

    if isinstance(exc, Http404):
        code, message = "not_found", _("Запись не найдена или недоступна.")
    elif isinstance(exc, PermissionDenied):
        code, message = "forbidden", _("Недостаточно прав.")
    else:
        code = exc.get_codes() if isinstance(exc.get_codes(), str) else "error"
        message = _first_message(exc.detail)
    response.data = {"code": code, "message": message, "fields": {}}
    return response
