"""Project-level views."""

from django.conf import settings
from django.http import JsonResponse

APP_NAME = "ee471-cicd-playground"


def read_version() -> str:
    """Return the content of the VERSION file at the repository root, or "unknown"."""
    version_file = settings.BASE_DIR / "VERSION"
    try:
        version = version_file.read_text(encoding="utf-8").strip()
    except OSError:
        return "unknown"
    return version or "unknown"


def version(request):
    """GET /version/ -> {"version": "<semver>", "app": "<name>"}; read on every request."""
    return JsonResponse({"version": read_version(), "app": APP_NAME})


def hello(request):
    """GET /api/hello/?name=<name> -> {"message": "Hello, <name>!"}."""
    name = (request.GET.get("name") or "").strip()
    if not name:
        return JsonResponse({"error": "name query parameter is required"}, status=400)
    return JsonResponse({"message": f"Hello, {name}!"})
