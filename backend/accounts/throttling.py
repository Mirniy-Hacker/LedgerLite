import hashlib

from rest_framework.throttling import SimpleRateThrottle


class LoginIPThrottle(SimpleRateThrottle):
    scope = "login_ip"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class LoginUsernameThrottle(SimpleRateThrottle):
    """Limits guessing one account's password. Bound to the address as well, so a
    stranger cannot lock the real user out."""

    scope = "login_username"

    def get_cache_key(self, request, view):
        username = str(request.data.get("username", "")) if hasattr(request.data, "get") else ""
        raw = f"{username.strip().lower()}|{self.get_ident(request)}"
        ident = hashlib.sha256(raw.encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": ident}
