from datetime import timedelta, date
from django import forms
from django.conf import settings
from django.db.models import Q, Sum, Count
from django.http import HttpResponseForbidden, JsonResponse
from django.shortcuts import get_object_or_404, render, redirect
from django.utils import timezone
from django.views.decorators.http import require_POST
import json, uuid
from .models import Voucher, Hotel, Booking, Experience, Request, Visit

ROOMS = [
    ("Classic", 201, 28, 2, 0, "1505693416388-ac5ce068fe85", "A quiet double with a reading corner and a walk-in shower."),
    ("Suite", 301, 46, 4, 55, "1578683010236-d716f9a3f461", "A king bedroom and a separate lounge for slow breakfasts and late conversations."),
    ("Sky", 501, 62, 4, 105, "1611892440504-42a792e24d32", "Our top-floor retreat with a private balcony, a lounge and a generous bath."),
]


def offers(day):
    return Experience.objects.filter(active=True).filter(
        Q(starts=None) | Q(starts__lte=day), Q(ends=None) | Q(ends__gte=day)
    )


def managed(user):
    if not user.is_authenticated:
        return Hotel.objects.none()
    return Hotel.objects.all() if user.is_superuser else user.properties.all()


class Enquiry(forms.ModelForm):
    when = forms.DateTimeField(widget=forms.DateTimeInput(attrs={"type": "datetime-local"}), label="Preferred time (UTC)")
    guests = forms.IntegerField(min_value=1, max_value=1000)
    notes = forms.CharField(max_length=800, required=False, widget=forms.Textarea(attrs={"rows": 3}))

    class Meta:
        model = Request
        fields = ["when", "guests", "notes"]

    def clean_when(self):
        value = self.cleaned_data["when"]
        if value <= timezone.now():
            raise forms.ValidationError("Choose a future time.")
        return value


def property_page(request, pk, room=None):
    h = get_object_or_404(Hotel, pk=pk)
    rooms = [dict(name=n, number=num, size=s, people=p, rate=h.rate+fee, photo=img, story=desc)
             for n,num,s,p,fee,img,desc in ROOMS if not room or room == n.lower()]
    if not rooms:
        from django.http import Http404
        raise Http404
    services = offers(timezone.localdate()).filter(hotel=h).order_by("category","title")
    form = Enquiry(request.POST or None, initial={"guests": 2})
    user = request.user
    if request.method == "POST":
        if not user.is_authenticated:
            return HttpResponseForbidden()
        if form.is_valid():
            item = form.save(commit=False)
            item.hotel, item.user = h, user
            choice = request.POST.get("service")
            item.service = get_object_or_404(services, pk=choice).title if choice else "Personal concierge"
            item.save()
            return redirect(f"/hotels/{pk}/#requests")
    return render(request, "hotel.html", dict(h=h,catalog_only=settings.CATALOG_ONLY, rooms=rooms, single=room, services=services, form=form,
        manager=managed(user).filter(pk=pk).exists(),
        requests=h.request_set.filter(user=user).order_by("-pk")[:12] if user.is_authenticated else []))


class Brand(forms.ModelForm):
    accent = forms.RegexField(r"^#[0-9a-fA-F]{6}$", widget=forms.TextInput(attrs={"type":"color"}))
    rate = forms.IntegerField(min_value=21, max_value=100000)
    class Meta:
        model = Hotel
        fields = ["name","rate","story","accent","perks","logo","video","panorama"]


class Offer(forms.ModelForm):
    class Meta:
        model = Experience
        fields = ["category","title","description","price","starts","ends","active"]
        widgets = {k: forms.DateInput(attrs={"type":"date"}) for k in ("starts","ends")}

    def clean(self):
        data = super().clean()
        if data.get("starts") and data.get("ends") and data["starts"] > data["ends"]:
            raise forms.ValidationError("Check the offer dates.")
        return data


def desk(request, pk):
    h = get_object_or_404(managed(request.user), pk=pk)
    data = request.POST
    action = data.get("action")
    brand = Brand(data if action=="brand" else None, instance=h)
    offer = Offer(data if action=="offer" else None, instance=get_object_or_404(h.experience_set, pk=request.GET["edit"]) if "edit" in request.GET else None)
    if action=="brand" and brand.is_valid():
        brand.save()
        return redirect(request.path)
    if action=="offer" and offer.is_valid():
        item = offer.save(commit=False)
        item.hotel = h
        item.save()
        return redirect(request.path)
    if action=="credit":
        enquiry = get_object_or_404(h.request_set,pk=data["id"])
        amount = forms.IntegerField(min_value=1,max_value=500)
        try:
            value = amount.clean(data.get("value"))
        except forms.ValidationError:
            return HttpResponseForbidden()
        Voucher.objects.get_or_create(request=enquiry,defaults=dict(hotel=h,value=value))
        return redirect(request.path)
    if action=="status" and data["status"] in ["Confirmed","Declined","Completed","Pending"]:
        h.request_set.filter(pk=data["id"]).update(status=data["status"])
        return redirect(request.path)
    if action=="stay" and data.get("stage") in ["Reserved","Checked in","Checked out"] and data.get("housekeeping") in ["Ready","To clean","Maintenance"]:
        booking = get_object_or_404(h.booking_set, pk=data["id"], cancelled=False)
        booking.extras.update(stage=data["stage"], housekeeping=data["housekeeping"])
        booking.save(update_fields=["extras"])
        return redirect(request.path)
    bookings = h.booking_set.filter(cancelled=False).select_related("user").order_by("arrival")
    today = timezone.localdate()
    visits = h.visit_set.all()
    try:
        start = date.fromisoformat(request.GET.get("week",""))
        if not 1900 <= start.year <= 9900:
            start = today
    except ValueError:
        start = today
    days = [start+timedelta(days=i) for i in range(7)]
    calendar = []
    active = list(bookings.filter(arrival__lt=start+timedelta(days=7),departure__gt=start))
    for room, number, *_ in ROOMS:
        calendar.append((room,number,[next((b for b in active if b.room==room and b.arrival<=day<b.departure),None) for day in days]))
    toured = bookings.filter(extras__toured=True)
    views = visits.count()
    return render(request, "desk.html", dict(h=h, brand=brand, offer=offer, bookings=bookings,
        calendar=calendar,days=days,previous=start-timedelta(days=7),following=start+timedelta(days=7),
        assisted_count=toured.count(),views=views,
        requests=h.request_set.select_related("user").order_by("-pk"), services=h.experience_set.all(),
        value=bookings.aggregate(v=Sum("total"))["v"] or 0,
        occupied=bookings.filter(arrival__lte=today,departure__gt=today).count(),
        assisted=bookings.filter(extras__toured=True).aggregate(v=Sum("total"))["v"] or 0,
        tours=visits.values("room").annotate(views=Count("pk"),duration=Sum("seconds"))))


@require_POST
def track(request):
    try:
        body = json.loads(request.body)
        room = body["room"]
        if room not in [r[0] for r in ROOMS]:
            raise ValueError
        visitor = request.session.setdefault("visitor", str(uuid.uuid4()))
        h = get_object_or_404(Hotel, pk=int(body["hotel"]))
        if "seconds" in body:
            Visit.objects.filter(pk=body["id"],visitor=visitor,hotel=h,room=room).update(seconds=max(0,min(int(body["seconds"]),3600)))
            return JsonResponse({"ok":True})
        visit = Visit.objects.create(visitor=visitor,hotel=h,room=room)
        return JsonResponse({"id":visit.pk})
    except (TypeError,ValueError,KeyError):
        return JsonResponse({"error":"Invalid visit"},status=400)
