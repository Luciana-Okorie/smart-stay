from django.conf import settings
from .hospitality import offers, managed
from .models import Visit, Voucher
import json, os, uuid, urllib.request
from datetime import date
from django.http import JsonResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.db import transaction, IntegrityError
from django.views.decorators.csrf import ensure_csrf_cookie
from .models import Booking, Hotel, Hold, Preferences, Subscriber
from django.utils.timezone import now
from datetime import timedelta


def error(message):
    return JsonResponse({"error": message}, status=400)


@ensure_csrf_cookie
def api(request):
    u = request.user
    if request.method == "GET":
        return JsonResponse(
            dict(
                catalogOnly=settings.CATALOG_ONLY,
                vouchers=list(Voucher.objects.filter(request__user=u,booking=None).values("hotel","code","value")) if u.is_authenticated else [],
                returning=list(Booking.objects.filter(user=u,cancelled=False,departure__lte=date.today(),extras__stage="Checked out").values_list("hotel_id",flat=True).distinct()) if u.is_authenticated else [],
                services=list(offers(date.today()).values("id","hotel","title","price","description")),
                managed=list(managed(u).values_list("pk",flat=True)),
                name=u.first_name if u.is_authenticated else "",
                prefs=(
                    Preferences.objects.filter(user=u).values("plans", "alerts").first()
                    if u.is_authenticated
                    else None
                ),
                inventory=list(
                    Booking.objects.filter(
                        cancelled=False, departure__gt=date.today()
                    ).values("hotel", "room", "arrival", "departure")
                )
                + list(
                    Hold.objects.filter(expires__gt=now())
                    .exclude(user_id=u.pk)
                    .values("hotel", "room", "arrival", "departure")
                ),
                desk=(
                    list(
                        Booking.objects.order_by("-created").values(
                            "ref",
                            "hotel__name",
                            "user__email",
                            "total",
                            "room",
                            "arrival",
                            "departure",
                            "method",
                            "cancelled",
                            "created",
                        )
                    )
                    if u.is_superuser
                    else None
                ),
                hotels=list(Hotel.objects.values().order_by("id")),
                today=date.today(),
                email=(u.email or u.username) if u.is_authenticated else "",
                staff=u.is_staff,
                ai=bool(os.getenv("OPENAI_API_KEY")),
                saved=(
                    list(u.hotel_set.values_list("pk", flat=True))
                    if u.is_authenticated
                    else []
                ),
                trips=(
                    list(
                        Booking.objects.filter(user=u)
                        .order_by("-arrival")
                        .values(
                            "ref",
                            "hotel__name",
                            "arrival",
                            "departure",
                            "total",
                            "room",
                            "cancelled",
                            "guests",
                            "method",
                            "extras",
                        )
                    )
                    if u.is_authenticated
                    else []
                ),
            )
        )
    if request.method != "POST":
        return error("POST required")
    try:
        d = json.loads(request.body)
        action = d["action"]
        if action in ["register", "login"]:
            email = d["email"].strip().lower()
            validate_email(email)
            password = d["password"]
            if action == "register":
                if len(email) > 150 or len(password) < 8:
                    return error(
                        "Use a shorter email and at least eight password characters."
                    )
                u = User.objects.create_user(email, email, password)
            else:
                u = authenticate(username=email, password=password)
                if not u:
                    return error("Check your email and password.")
            login(request, u)
        elif action == "logout":
            logout(request)
        elif action == "subscribe":
            email = d["email"].strip().lower()
            validate_email(email)
            Subscriber.objects.get_or_create(email=email)
        elif not u.is_authenticated:
            return error("Please sign in first.")
        elif action == "profile":
            u.first_name = d["name"].strip()[:80]
            u.save(update_fields=["first_name"])
            Preferences.objects.update_or_create(
                user=u, defaults={"alerts": bool(d["alerts"])}
            )
        elif action == "saveplan":
            pref, _ = Preferences.objects.get_or_create(user=u)
            pref.plans = [str(d["plan"])[:4000]] + pref.plans[:9]
            pref.save()
        elif action == "release":
            Hold.objects.filter(user=u).delete()
        elif action == "save":
            h = Hotel.objects.get(pk=d["hotel"])
            if d["value"]:
                h.fans.add(u)
            else:
                h.fans.remove(u)
        elif action == "cancel":
            with transaction.atomic():
                target = Booking.objects.select_for_update().filter(
                    ref=uuid.UUID(d["ref"]), **({} if u.is_superuser else {"user": u})
                ).first()
                if target and not target.cancelled:
                    if target.extras.get("stage") in ("Checked in","Checked out"):
                        return error("Contact the property about this stay.")
                    target.cancelled = True
                    target.save(update_fields=["cancelled"])
                    Voucher.objects.filter(booking=target).update(booking=None)
        elif action in ["book", "hold"]:
            a, b = map(date.fromisoformat, [d["arrival"], d["departure"]])
            guests = int(d["guests"])
            room = d["room"]
            nights = (b - a).days
            if (
                a < date.today()
                or not 1 <= nights <= 30
                or room not in ["Classic", "Suite", "Sky"]
                or not 1 <= guests <= (2 if room == "Classic" else 4)
            ):
                return error("Check dates and occupancy. Maximum stay is 30 nights.")
            with transaction.atomic():
                h = Hotel.objects.select_for_update().get(pk=d["hotel"])
                ref = uuid.UUID(d["ref"])
                if Booking.objects.filter(ref=ref, user=u).exists():
                    return JsonResponse(dict(ref=ref))
                if Booking.objects.filter(
                    hotel=h, room=room, cancelled=False, arrival__lt=b, departure__gt=a
                ).exists():
                    return error(
                        "Room already booked. Try the other room or different dates."
                    )
                slot = dict(hotel=h, room=room, arrival=a, departure=b)
                if (
                    Hold.objects.filter(
                        hotel=h,
                        room=room,
                        arrival__lt=b,
                        departure__gt=a,
                        expires__gt=now(),
                    )
                    .exclude(user=u)
                    .exists()
                ):
                    return error("Another guest is checking out. Try another room.")
                if action == "hold":
                    expires = now() + timedelta(minutes=10)
                    Hold.objects.update_or_create(
                        user=u, defaults=dict(**slot, expires=expires)
                    )
                    return JsonResponse(dict(expires=expires))
                if not Hold.objects.filter(user=u, expires__gt=now(), **slot).exists():
                    return error(
                        "Hold expired. Return to room selection and try again."
                    )
                method = d["method"]
                if method not in [
                    "Card",
                    "Bank transfer",
                    "Mobile money",
                    "PayPal",
                    "Apple Pay",
                    "Google Pay",
                    "Pay at hotel",
                ]:
                    return error("Select a payment option.")
                extras = dict(
                    breakfast=bool(d.get("breakfast")),
                    pickup=bool(d.get("pickup")),
                    guest=str(d.get("guest", ""))[:100],
                    requests=str(d.get("requests", ""))[:300],
                )
                total = (
                    nights
                    * (
                        h.rate
                        + {"Classic": 0, "Suite": 55, "Sky": 105}[room]
                        + 15 * extras["breakfast"]
                    )
                    + 30 * extras["pickup"]
                )
                if d.get("deal") and h.pk in [1, 5]:
                    total -= 20
                if d.get("service"):
                    item = offers(date.today()).filter(hotel=h, pk=int(d["service"]), price__gt=0).first()
                    if not item:
                        return error("This experience is no longer available.")
                    total += item.price
                    extras.update(service=item.title, service_price=item.price)
                if Booking.objects.filter(user=u,hotel=h,cancelled=False,departure__lte=date.today(),extras__stage="Checked out").exists():
                    extras["loyalty"] = total // 20
                    total -= extras["loyalty"]
                voucher = None
                if d.get("voucher"):
                    voucher = Voucher.objects.select_for_update().filter(
                        hotel=h,code=uuid.UUID(d["voucher"]),booking=None,request__user=u
                    ).first()
                    if not voucher or voucher.value > total:
                        return error("Check your voucher and total.")
                    extras["credit"] = voucher.value
                    total -= voucher.value
                visitor = request.session.get("visitor")
                extras["toured"] = bool(visitor and Visit.objects.filter(
                    visitor=visitor, hotel=h, room=room, created__gte=now()-timedelta(days=1)
                ).exists())
                if total != d["total"]:
                    return error("Price changed. Reload to review.")
                Hold.objects.filter(user=u).delete()
                booking = Booking.objects.create(
                    method=method,
                    extras=extras,
                    ref=ref,
                    hotel=h,
                    user=u,
                    arrival=a,
                    departure=b,
                    room=room,
                    guests=guests,
                    total=total,
                )
                if voucher:
                    voucher.booking = booking
                    voucher.save(update_fields=["booking"])
            send_mail(
                f"Smart Stay | Your stay at {h.name} • Demo",
                f"{ref} | {h.name} | {room} | {a} to {b} | USD {total} | No charge",
                None,
                [u.email],
                fail_silently=True,
            )
            return JsonResponse(dict(ref=ref))
        elif action == "plan" and os.getenv("OPENAI_API_KEY"):
            body = dict(
                model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
                max_completion_tokens=600,
                messages=[
                    dict(
                        role="system",
                        content="Write a concise day by day itinerary. No invented bookings or live prices.",
                    ),
                    dict(role="user", content=d["prompt"][:800]),
                ],
            )
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps(body).encode(),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + os.environ["OPENAI_API_KEY"],
                },
            )
            try:
                with urllib.request.urlopen(req, timeout=25) as r:
                    return JsonResponse(
                        dict(plan=json.load(r)["choices"][0]["message"]["content"])
                    )
            except (OSError, KeyError, IndexError):
                return error("AI unavailable. Try the local planner.")
        else:
            return error("Unknown request")
        return JsonResponse(dict(ok=True))
    except IntegrityError:
        return error("Already registered or duplicate request.")
    except (
        ValueError,
        KeyError,
        ValidationError,
        TypeError,
        AttributeError,
        Hotel.DoesNotExist,
    ):
        return error("Check your details.")
