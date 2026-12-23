from django.conf import settings
from django.db import OperationalError, ProgrammingError
from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers
from django.utils.deprecation import MiddlewareMixin


class HostedAccess(MiddlewareMixin):
    def process_request(self, request):
        if settings.CATALOG_ONLY and (request.method not in ("GET","HEAD") or request.path.startswith(("/admin/","/desk/"))):
            return JsonResponse({"error":"Read-only preview. Open the interactive demo to simulate a booking."}, status=503)

    def process_exception(self, request, exception):
        if request.path.startswith("/api/") and isinstance(exception, (OperationalError, ProgrammingError)):
            return JsonResponse({"error":"The booking database is unavailable."}, status=503)

    def process_response(self, request, response):
        if request.path.startswith(("/api/", "/desk/", "/admin/", "/hotels/")):
            add_never_cache_headers(response)
        return response
