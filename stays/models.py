import uuid
from django.db import models
from django.contrib.auth.models import User


class Hotel(models.Model):
    name = models.CharField(max_length=80)
    city = models.CharField(max_length=50)
    area = models.CharField(max_length=60)
    rate = models.PositiveIntegerField()
    score = models.FloatField()
    photo = models.CharField(max_length=100)
    lat = models.FloatField()
    lng = models.FloatField()
    perks = models.CharField(max_length=150)
    fans = models.ManyToManyField(User, blank=True)
    managers = models.ManyToManyField(User, blank=True, related_name="properties")
    story = models.TextField(blank=True)
    accent = models.CharField(max_length=7, default="#152e36")
    panorama = models.URLField(blank=True)
    logo = models.URLField(blank=True)
    video = models.URLField(blank=True)
    featured = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class Booking(models.Model):
    ref = models.UUIDField(primary_key=True, default=uuid.uuid4)
    hotel = models.ForeignKey(Hotel, on_delete=models.PROTECT)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    arrival = models.DateField()
    departure = models.DateField()
    guests = models.PositiveSmallIntegerField()
    room = models.CharField(max_length=30)
    total = models.PositiveIntegerField()
    cancelled = models.BooleanField(default=False)
    method = models.CharField(max_length=40, default="Card")
    extras = models.JSONField(default=dict)
    created = models.DateTimeField(auto_now_add=True, null=True)


class Hold(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    room = models.CharField(max_length=30)
    arrival = models.DateField()
    departure = models.DateField()
    expires = models.DateTimeField()


class Preferences(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    plans = models.JSONField(default=list)
    alerts = models.BooleanField(default=True)


class Subscriber(models.Model):
    email = models.EmailField(unique=True)


class Experience(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    category = models.CharField(max_length=32)
    title = models.CharField(max_length=90)
    description = models.TextField()
    price = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=True)
    starts = models.DateField(null=True, blank=True)
    ends = models.DateField(null=True, blank=True)


class Request(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    service = models.CharField(max_length=120)
    when = models.DateTimeField()
    guests = models.PositiveIntegerField()
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=20, default="Pending")


class Visit(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    room = models.CharField(max_length=20)
    visitor = models.UUIDField()
    created = models.DateTimeField(auto_now_add=True)
    seconds = models.PositiveIntegerField(default=0)


class Voucher(models.Model):
    code = models.UUIDField(primary_key=True, default=uuid.uuid4)
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    request = models.OneToOneField(Request, on_delete=models.PROTECT)
    value = models.PositiveIntegerField()
    booking = models.OneToOneField(Booking, null=True, blank=True, on_delete=models.PROTECT)
