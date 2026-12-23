"""One WSGI entry point for the API and the Django-rendered pages."""
import os
from urllib.parse import parse_qs, unquote
os.environ["VERCEL"] = "1"
from core.wsgi import application as django_app
from django.conf import settings

if settings.CATALOG_ONLY:
    # Isolated sample inventory. Public requests cannot write to it.
    from django.core.management import call_command
    call_command("migrate", interactive=False, verbosity=0)
    call_command("seed", verbosity=0)


def app(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    if path.rstrip("/") in ("/api/backend", "/api/backend.py", "/backend", "/backend.py", ""):
        route = parse_qs(environ.get("QUERY_STRING", "")).get("route", ["api"])[-1]
        path = "/" + unquote(route).strip("/")
    if not path.startswith("/static/"):
        path = path.rstrip("/") + "/"
    environ["PATH_INFO"] = path
    environ["SCRIPT_NAME"] = ""
    return django_app(environ, start_response)


application = app
