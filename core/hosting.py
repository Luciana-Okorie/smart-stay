import os
import secrets
import tempfile
from urllib.parse import unquote, urlsplit, parse_qs
from django.core.exceptions import ImproperlyConfigured


def postgres(url):
    parts = urlsplit(url)
    if parts.scheme not in ("postgres", "postgresql") or not parts.hostname or not parts.path.strip("/"):
        raise ImproperlyConfigured("Set a valid PostgreSQL DATABASE_URL.")
    ssl = parse_qs(parts.query).get("sslmode", ["require"])[0]
    if ssl not in ("require", "verify-ca", "verify-full"):
        raise ImproperlyConfigured("Hosted PostgreSQL requires TLS.")
    return dict(
        ENGINE="django.db.backends.postgresql",
        NAME=unquote(parts.path[1:]),
        HOST=parts.hostname, PORT=parts.port or 5432,
        USER=unquote(parts.username or ""), PASSWORD=unquote(parts.password or ""),
        CONN_MAX_AGE=0, DISABLE_SERVER_SIDE_CURSORS=True,
        OPTIONS={"sslmode":ssl,"connect_timeout":8,"prepare_threshold":None},
    )


def configure(namespace):
    env = os.environ
    hosted = env.get("VERCEL") == "1"
    url = env.get("DATABASE_URL") or env.get("POSTGRES_URL")
    catalog = hosted and not (url and env.get("SECRET_KEY"))
    namespace["CATALOG_ONLY"] = catalog
    if catalog:
        namespace["DATABASES"] = {"default":dict(
            ENGINE="django.db.backends.sqlite3",
            NAME=os.path.join(tempfile.gettempdir(), "smartstay-") + secrets.token_hex(12) + ".sqlite3",
        )}
    elif url:
        namespace["DATABASES"] = {"default":postgres(url)}
    if hosted:
        hosts = {"luciana-okorie-smart-stay.vercel.app"}
        for key in ("VERCEL_URL","VERCEL_BRANCH_URL","VERCEL_PROJECT_PRODUCTION_URL"):
            if env.get(key):
                hosts.add(env[key])
        hosts.update(h.strip() for h in env.get("HOSTS","").split(",") if h.strip())
        namespace.update(
            DEBUG=False, ALLOWED_HOSTS=sorted(hosts),
            CSRF_TRUSTED_ORIGINS=["https://" + h for h in sorted(hosts)],
            SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO","https"),
            SESSION_COOKIE_SECURE=True, CSRF_COOKIE_SECURE=True,
            SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
            CSRF_COOKIE_SAMESITE="Lax",
        )
