from django.contrib import admin
from django.urls import include, path, re_path

from config.views import health, spa

urlpatterns = [
    path("api/health", health),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("crm.urls")),
    path("admin/", admin.site.urls),
    # Everything else is a client-side route of the SPA.
    re_path(r"^(?!api/|admin/|static/|assets/).*$", spa),
]
