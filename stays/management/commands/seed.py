from django.core.management.base import BaseCommand
from stays.models import Hotel


class Command(BaseCommand):
    def handle(self, **kwargs):
        for i, row in enumerate(
            [
                (
                    "Casa Taman",
                    "Bali",
                    "Ubud",
                    148,
                    4.9,
                    "1520250497591-112f2f40a3f4",
                    -8.51,
                    115.26,
                    "Pool · Spa · Breakfast",
                ),
                (
                    "Smart Stay Lagos",
                    "Lagos",
                    "Victoria Island",
                    112,
                    4.8,
                    "1566073771259-6a8506099945",
                    6.43,
                    3.42,
                    "Pool · Gym · Restaurant",
                ),
                (
                    "Atlas Terrace",
                    "Marrakech",
                    "Palmeraie",
                    185,
                    4.9,
                    "1445019980597-93fa8acb246c",
                    31.68,
                    -7.98,
                    "Spa · Breakfast · Terrace",
                ),
                (
                    "Azure Bay",
                    "Bali",
                    "Nusa Dua",
                    224,
                    4.8,
                    "1540541338287-41700207dee6",
                    -8.8,
                    115.23,
                    "Beach · Pool · Breakfast",
                ),
                (
                    "Lagoon Court",
                    "Lagos",
                    "Ikoyi",
                    97,
                    4.7,
                    "1542314831-068cd1dbfeeb",
                    6.45,
                    3.44,
                    "Pool · Restaurant · Gym",
                ),
                (
                    "Pine & Snow",
                    "Banff",
                    "Bow Valley",
                    205,
                    4.9,
                    "1510798831971-661eb04b3739",
                    51.18,
                    -115.57,
                    "Fireplace · Breakfast · Terrace",
                ),
                (
                    "Maison Sel",
                    "Marrakech",
                    "Medina",
                    122,
                    4.7,
                    "1571003123894-1f0594d2b5d9",
                    31.63,
                    -7.99,
                    "Pool · Spa · Terrace",
                ),
                (
                    "Summit Lodge",
                    "Banff",
                    "Tunnel Mountain",
                    189,
                    4.8,
                    "hero",
                    51.19,
                    -115.54,
                    "Pool · Gym · Spa",
                ),
            ],
            1,
        ):
            Hotel.objects.get_or_create(
                pk=i,
                defaults=dict(
                    zip("name city area rate score photo lat lng perks".split(), row)
                ),
            )
        for i, (city, name, area, lat, lng, photo) in enumerate(
            [
                (
                    "Paris",
                    "Maison Lumière",
                    "Left Bank",
                    48.85,
                    2.34,
                    "1502602898657-3e91760cbb34",
                ),
                (
                    "London",
                    "The Westminster",
                    "Westminster",
                    51.5,
                    -0.12,
                    "1513635269975-59663e0ac1ad",
                ),
                (
                    "Dubai",
                    "Dune House",
                    "Downtown",
                    25.2,
                    55.27,
                    "1512453979798-5ea266f8880c",
                ),
                (
                    "Cape Town",
                    "Table Bay Villa",
                    "Waterfront",
                    -33.91,
                    18.42,
                    "1580060839134-75a5edca2e99",
                ),
            ],
            9,
        ):
            Hotel.objects.get_or_create(
                pk=i,
                defaults=dict(
                    city=city,
                    name=name,
                    area=area,
                    lat=lat,
                    lng=lng,
                    photo=photo,
                    rate=240 - (i - 9) * 22,
                    score=4.8,
                    perks="Spa · Terrace · Breakfast",
                ),
            )

        from stays.models import Experience
        catalog = [
            ("Dining", "The garden table", "A three-course dinner for two. Grilled fish, seasonal greens and citrus tart.", 85),
            ("Wellness", "A quiet hour", "A private 60-minute massage for one guest.", 65),
            ("Experiences", "A local afternoon", "A guided neighbourhood walk with a stop for coffee, for two.", 40),
            ("Events", "Weddings & private events", "Ask for a venue tour or a tailored quote. Include your preferred layout and budget.", 0),
            ("Offers", "Anniversary evening", "Flowers, a dinner for two and a handwritten welcome card.", 125),
            ("Offers", "Executive arrival", "Airport pickup and two hours in a private meeting room.", 90),
            ("Offers", "Family weekend", "A picnic for four and a guided family activity.", 75),
            ("Gifts", "A gift of dinner", "Request a personalised dining voucher for two. Issued by the hotel after confirmation.", 85),
        ]
        for hotel in Hotel.objects.all():
            if hotel.experience_set.exists():
                continue
            for category, title, description, price in catalog:
                Experience.objects.get_or_create(hotel=hotel, title=title, defaults=dict(
                    category=category, description=description, price=price))
        Hotel.objects.filter(name="Smart Stay Lagos",story="").update(
            featured=True, accent="#183f39", story="Start with coffee in the garden on Victoria Island. Spend the afternoon exploring Lagos galleries, then return for a long dinner under the palms.")
