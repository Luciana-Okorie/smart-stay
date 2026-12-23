"""Export only synthetic records, never the developer's database."""
import os
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
import django
from django.conf import settings
settings.DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
django.setup()
from django.core.management import call_command
from stays.models import Hotel, Experience
import json

call_command("migrate", verbosity=0)
call_command("seed")
catalog = dict(
    hotels=list(Hotel.objects.order_by("pk").values()),
    services=list(Experience.objects.values("id", "hotel", "title", "description", "price")),
)
(root / "preview" / "fixtures.json").write_text(json.dumps(catalog), encoding="utf8")
