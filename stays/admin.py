from django.contrib import admin
from .models import Hotel, Booking

admin.site.register(Hotel)


@admin.register(Booking)
class Desk(admin.ModelAdmin):
    list_display = (
        "ref",
        "hotel",
        "room",
        "arrival",
        "departure",
        "guests",
        "user",
        "total",
        "cancelled",
    )
    list_filter = ("cancelled", "hotel", "arrival")
    readonly_fields = (
        "ref",
        "hotel",
        "room",
        "arrival",
        "departure",
        "guests",
        "user",
        "total",
    )

    def has_add_permission(self, request):
        return False


from .models import Subscriber

admin.site.register(Subscriber)
