from django.conf import settings
from django.contrib import admin
from django.contrib.auth import authenticate, login, logout
from django.http import HttpResponse
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import LoginSerializer, UserSerializer
from accounts.throttling import LoginIPThrottle, LoginUsernameThrottle
from crm.errors import BusinessError


def session_payload(user):
    return {
        "user": UserSerializer(user).data if user.is_authenticated else None,
        "currency": settings.CURRENCY,
    }


@method_decorator(ensure_csrf_cookie, name="dispatch")
class SessionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(session_payload(request.user))


# DRF exempts anonymous requests from CSRF checks; login needs them explicitly.
@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [LoginIPThrottle, LoginUsernameThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(request, **serializer.validated_data)
        if user is None:
            raise BusinessError("invalid_credentials", _("Неверный логин или пароль."))
        login(request, user)
        return Response(session_payload(user))


def admin_login(request):
    """The admin form signs in the same accounts, so it shares the same limits."""
    if request.method == "POST":
        request.data = request.POST  # where the throttles look for the username
        allowed = [
            throttle().allow_request(request, None) for throttle in LoginView.throttle_classes
        ]
        if not all(allowed):
            return HttpResponse(_("Слишком много попыток. Подождите минуту."), status=429)
    return admin.site.login(request)


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=204)
