from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.views.decorators.http import require_safe


@require_safe
def health(request):
    """Liveness only. The host probes this constantly; touching the database here
    would keep a scale-to-zero PostgreSQL awake around the clock."""
    return JsonResponse({"status": "ok"})


@require_safe
def spa(request):
    index = settings.FRONTEND_DIST / "index.html"
    if not index.is_file():
        return HttpResponse("Frontend is not built. Run `npm run build` in frontend/.", status=503)
    response = HttpResponse(index.read_bytes(), content_type="text/html; charset=utf-8")
    response.headers["Cache-Control"] = "no-cache"
    return response
