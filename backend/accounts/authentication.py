from django.utils.translation import gettext as _
from rest_framework import authentication, exceptions


class SessionAuthentication(authentication.SessionAuthentication):
    """Session auth that answers 401, not 403, when nobody is signed in, so the
    client can tell "sign in again" from "you may not do this"."""

    def authenticate_header(self, request):
        return "Session"

    def enforce_csrf(self, request):
        try:
            super().enforce_csrf(request)
        except exceptions.PermissionDenied as error:
            # The original text is English only and written for developers.
            raise exceptions.PermissionDenied(
                _("Не удалось подтвердить запрос. Обновите страницу и повторите.")
            ) from error
