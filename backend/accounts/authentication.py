from rest_framework import authentication


class SessionAuthentication(authentication.SessionAuthentication):
    """Session auth that answers 401, not 403, when nobody is signed in, so the
    client can tell "sign in again" from "you may not do this"."""

    def authenticate_header(self, request):
        return "Session"
