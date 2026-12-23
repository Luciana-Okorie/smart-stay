from django.test import TestCase
from django.core.management import call_command
from django.contrib.auth.models import User
from datetime import date, timedelta
from uuid import uuid4
from .models import Booking


class Flow(TestCase):
    def setUp(self):
        call_command("seed")
        self.a, self.b = [User.objects.create_user(x) for x in ("alice", "bob")]
        self.client.force_login(self.a)
        self.d = dict(
            action="book",
            method="Card",
            hotel=1,
            room="Classic",
            guests=2,
            total=296,
            arrival=date.today() + timedelta(days=1),
            departure=date.today() + timedelta(days=3),
            ref=str(uuid4()),
        )

    def send(self, **kw):
        return self.client.post(
            "/api/", {**self.d, **kw}, content_type="application/json"
        ).status_code

    def test_conflict(self):
        self.assertEqual(self.send(action="hold"), 200)
        self.assertEqual(self.send(), 200)
        self.assertEqual(self.send(), 200)
        self.assertEqual(Booking.objects.count(), 1)
        self.client.force_login(self.b)
        self.send(action="cancel")
        self.assertEqual(self.send(ref=str(uuid4())), 400)
        self.client.force_login(self.a)
        self.send(action="cancel")
        self.assertEqual(self.send(action="hold", ref=str(uuid4())), 200)
        self.assertEqual(self.send(ref=str(uuid4())), 200)

    def test_validation(self):
        self.assertEqual(self.send(total=1), 400)
        self.assertEqual(self.send(guests=4), 400)
        self.assertEqual(self.send(departure=self.d["arrival"]), 400)
        self.client.logout()
        self.assertEqual(self.send(), 400)

    def test_assets(self):
        for path in ("/", "/static/admin/css/base.css", "/hero.jpg"):
            self.assertEqual(self.client.get(path).status_code, 200)

    def test_hold_and_access(self):
        from .models import Hold
        from django.utils.timezone import now

        self.assertEqual(self.send(action="hold"), 200)
        self.assertEqual(self.send(total=1), 400)
        self.client.force_login(self.b)
        self.assertIsNone(self.client.get("/api/").json()["desk"])
        self.assertEqual(self.send(action="hold"), 400)
        Hold.objects.update(expires=now() - timedelta(seconds=1))
        self.assertEqual(self.send(action="hold"), 200)
        self.assertEqual(self.send(), 200)
        self.a.is_superuser = True
        self.a.save()
        self.client.force_login(self.a)
        self.assertEqual(len(self.client.get("/api/").json()["desk"]), 1)

    def test_property_and_access(self):
        from .models import Hotel, Request
        h = Hotel.objects.get(featured=True)
        self.assertContains(self.client.get(f"/hotels/{h.pk}/"), "Dinner".lower())
        self.assertContains(self.client.get(f"/hotels/{h.pk}/rooms/sky/"), "501")
        url = f"/desk/{h.pk}/"
        self.assertEqual(self.client.get(url).status_code,404)
        self.client.post(f"/hotels/{h.pk}/",dict(when=f"{self.d['arrival']}T14:00",guests=2))
        r = Request.objects.get()
        self.b.properties.add(h)
        self.client.force_login(self.b)
        self.assertContains(self.client.get(url),"Personal concierge")
        self.assertContains(self.client.get(url+"?week=2026-12-21"), "Mon 21 Dec")
        self.assertEqual(self.client.get("/desk/1/").status_code,404)
        self.client.post(url,dict(action="status",id=r.pk,status="Confirmed"))
        r.refresh_from_db()
        self.assertEqual(r.status,"Confirmed")

    def test_extras_and_tours(self):
        from .models import Experience
        item = Experience.objects.filter(hotel_id=1,price__gt=0).first()
        other = Experience.objects.filter(hotel_id=2,price__gt=0).first()
        self.client.post("/api/tours/",dict(hotel=1,room="Classic"),content_type="application/json")
        self.assertEqual(self.send(action="hold"),200)
        self.assertEqual(self.send(service=other.pk,total=296+other.price),400)
        self.assertEqual(self.send(service=item.pk),400)
        self.assertEqual(self.send(service=item.pk,total=296+item.price),200)
        self.assertTrue(Booking.objects.get().extras["toured"])

    def test_credit_once_then_restore_on_cancellation(self):
        from .models import Request, Voucher
        from django.utils.timezone import now
        request = Request.objects.create(hotel_id=1,user=self.a,when=now(),guests=2,service="Gift")
        self.b.properties.add(1)
        self.client.force_login(self.b)
        for _ in range(2):
            self.client.post("/desk/1/",dict(action="credit",id=request.pk,value=25))
        voucher = Voucher.objects.get()
        self.client.force_login(self.a)
        self.assertEqual(self.send(action="hold"),200)
        self.assertEqual(self.send(voucher=str(voucher.pk),total=271),200)
        self.assertEqual(self.client.get("/api/").json()["vouchers"],[])
        self.assertEqual(self.send(action="cancel"),200)
        self.assertEqual(len(self.client.get("/api/").json()["vouchers"]),1)

    def test_browser_authentication(self):
        from django.test import Client
        client=Client(enforce_csrf_checks=True)
        self.assertEqual(client.get("/api/health/").json()["mode"],"connected")
        client.get("/api/",secure=True)
        account=dict(email="traveller@example.invalid",password="Travel-demo-123!")
        def submit(action, **kwargs):
            return client.post("/api/",{"action":action,**kwargs},content_type="application/json",
                secure=True, HTTP_ORIGIN="https://testserver",HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value)
        self.assertEqual(client.post("/api/",{},secure=True).status_code,403)
        self.assertEqual(submit("register",**account).status_code,200)
        self.assertEqual(client.get("/api/",secure=True).json()["email"],account["email"])
        self.assertEqual(submit("logout").status_code,200)
        self.assertEqual(client.get("/api/",secure=True).json()["email"],"")
        self.assertEqual(submit("login",**account).status_code,200)
        self.assertEqual(submit("save",hotel=1,value=True).status_code,200)
        self.assertEqual(client.get("/api/",secure=True).json()["saved"],[1])
        self.assertIn("no-store",client.get("/api/")["Cache-Control"])

    def test_read_only_preview(self):
        with self.settings(CATALOG_ONLY=True):
            self.assertTrue(self.client.get("/api/").json()["catalogOnly"])
            self.assertEqual(self.send(action="hold"),503)
            self.assertEqual(self.client.get("/admin/").status_code,503)

    def test_postgres_config(self):
        from core.hosting import postgres
        db=postgres("postgresql://guest:p%40ss@db.example.invalid:5432/stays?sslmode=require")
        self.assertEqual(db["PASSWORD"],"p@ss")
        self.assertEqual(db["NAME"],"stays")
        self.assertEqual(db["OPTIONS"]["sslmode"],"require")
