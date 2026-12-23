from django.contrib.staticfiles.views import serve as assets
from django.contrib import admin
from django.urls import path, re_path
from django.views.static import serve
from django.conf import settings
from stays.views import api

from stays import hospitality

urlpatterns = [
    path("hotels/<int:pk>/", hospitality.property_page),
    path("hotels/<int:pk>/rooms/<slug:room>/", hospitality.property_page),
    path("desk/<int:pk>/", hospitality.desk),
    path("api/tours/", hospitality.track),
    re_path(r"^static/(?P<path>.*)$", assets, {"insecure": True}),
    path("admin/", admin.site.urls),
    path("api/", api),
    re_path(
        r"^(?P<path>.*)$",
        lambda request, path: serve(
            request, path or "index.html", document_root=settings.BASE_DIR / "out"
        ),
    ),
]
