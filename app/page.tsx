"use client";
import { useEffect, useState, useRef } from "react";
import {
  Compass,
  Heart,
  MapPin,
  Map as MapIcon,
  CalendarDays,
  Users,
  Search,
  Sparkles,
  Star,
  X,
  SlidersHorizontal,
  UserRound,
  CheckCircle2,
} from "lucide-react";
import { Discovery } from "./Discovery";
import { preferences } from "./recommend";
import { Collection, useTourLog } from "./Collection";
import dynamic from "next/dynamic";
import { QRCodeSVG } from "qrcode.react";
const Panorama = dynamic(() => import("./Panorama"), { ssr: false });
const Tour = dynamic(() => import("./Tour"), {
  ssr: false,
  loading: () => <article>Preparing room…</article>,
});
const rooms = ["Classic", "Suite", "Sky"],
  numbers = ["201", "301", "501"],
  fees = [0, 55, 105];
const types = [
  "Villa",
  "Hotel",
  "Apartment",
  "Resort",
  "Hotel",
  "Cabin",
  "Apartment",
  "Cabin",
  "Hotel",
  "Apartment",
  "Resort",
  "Villa",
];
const faq = [
  [
    "How do I tour a room?",
    "Choose a property, select a room number and tap 3D tour. Drag to look around or use + and − to zoom. The models and photos illustrate sample stays.",
  ],
  [
    "Can I reserve a specific room?",
    "Yes. Pick 201, 301 or 501 on the room comparison panel. Continuing to checkout holds your choice for ten minutes. Starting another checkout replaces that hold.",
  ],
  [
    "Will I be charged?",
    "No. Every method is simulated. Never enter real payment details. Rates are priced in USD and other currencies are estimates.",
  ],
  [
    "What if I need to cancel?",
    "Open My trips and cancel the reservation. The room becomes available again and the payment history reflects a simulated reversal.",
  ],
  [
    "Where is my receipt?",
    "Open the account menu, choose Payment history and select a reservation. Choose Print and select Save as PDF.",
  ],
  [
    "How do I get help?",
    "For this local preview, contact the person who shared the demo. No hotel or support service receives requests.",
  ],
];
function Countdown({ until }: { until: number }) {
  const [time, setTime] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const n = Math.max(0, Math.ceil((until - time) / 1000));
  return (
    <b>
      {n
        ? "Room held · " +
          Math.floor(n / 60) +
          ":" +
          String(n % 60).padStart(2, "0")
        : "Hold expired · please reselect room"}
    </b>
  );
}
type Hotel = {
  panorama: string;
  featured: boolean;
  accent: string;
  story: string;
  id: number;
  name: string;
  city: string;
  area: string;
  photo: string;
  rate: number;
  score: number;
  perks: string;
  lat: number;
  lng: number;
};
type Trip = {
  method: string;
  extras: any;
  user__email: string;
  created: string;
  ref: string;
  hotel__name: string;
  arrival: string;
  departure: string;
  total: number;
  guests: number;
  room: string;
  cancelled: boolean;
};
type Data = {
  catalogOnly?: boolean;
  returning: number[];
  vouchers: { hotel: number; code: string; value: number }[];
  managed: number[];
  services: {
    id: number;
    hotel: number;
    title: string;
    price: number;
    description: string;
  }[];
  name: string;
  inventory: any[];
  desk: Trip[];
  prefs: { alerts: boolean; plans: string[] };
  today: string;
  email: string;
  staff: boolean;
  ai: boolean;
  hotels: Hotel[];
  saved: number[];
  trips: Trip[];
};
function Atlas({
  hotels,
  open,
  money,
}: {
  hotels: Hotel[];
  open: (h: Hotel) => void;
  money: (n: number) => string;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = false,
      dispose = () => {};
    import("leaflet").then((L) => {
      if (stop || !el.current) return;
      const m = L.map(el.current, { scrollWheelZoom: false });
      dispose = () => {
        m.remove();
      };
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(m);
      m.fitBounds(
        hotels.map((h) => [h.lat, h.lng] as [number, number]),
        { maxZoom: 14, padding: [55, 55] },
      );
      hotels.forEach((h) =>
        L.marker([h.lat, h.lng], {
          title: h.name,
          icon: L.divIcon({
            className: "pin",
            html: money(h.rate),
            iconSize: [84, 32],
          }),
        })
          .addTo(m)
          .on("click", () => open(h)),
      );
    });
    return () => {
      stop = true;
      dispose();
    };
  }, [hotels]);
  return (
    <div
      ref={el}
      style={{ height: 390, marginBottom: 24, borderRadius: 20, zIndex: 0 }}
    />
  );
}
const ideas: Record<string, string[]> = {
  Lagos: [
    "Walk through the Nike Art Gallery",
    "Explore Lekki Conservation Centre",
    "Watch the sunset at Tarkwa Bay",
  ],
  Paris: [
    "Visit the Musée d’Orsay",
    "Walk along the Seine",
    "Explore Montmartre",
  ],
  London: [
    "Tour the National Gallery",
    "Take a Thames walk",
    "Discover Borough Market",
  ],
  Dubai: [
    "Walk through Al Fahidi",
    "Explore Dubai Marina",
    "Visit the spice souk",
  ],
  "Cape Town": ["Walk the waterfront", "Visit Kirstenbosch", "Explore Bo-Kaap"],
  Bali: [
    "Visit the Tegallalang rice terraces",
    "Explore Ubud’s art market",
    "Spend the afternoon at Nusa Dua beach",
  ],
  Marrakech: [
    "Explore Jardin Majorelle",
    "Visit Bahia Palace",
    "Try street food at Jemaa el-Fnaa",
  ],
  Banff: [
    "Walk the Bow River trail",
    "Visit the Banff Park Museum",
    "Ride the Sulphur Mountain gondola",
  ],
};
const add = (s: string, n: number) =>
  new Date(Date.parse(s) + 86400000 * n).toISOString().slice(0, 10);
export default function Home() {
  const [data, set] = useState<Data>(),
    [city, C] = useState(""),
    [arrival, A] = useState(""),
    [departure, D] = useState(""),
    [guests, G] = useState(2),
    [mode, M] = useState("Explore"),
    [modal, P] = useState(""),
    [hotel, H] = useState<Hotel>(),
    [room, R] = useState("Classic"),
    [ref, F] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [currency, U] = useState("USD"),
    [filters, T] = useState(false),
    [price, Q] = useState(0),
    [perk, K] = useState(""),
    [score, S] = useState(0),
    [map, V] = useState(false),
    [prompt, W] = useState(""),
    [plan, Y] = useState(""),
    [fr, L] = useState(false),
    [photo, I] = useState(""),
    [pending, J] = useState("");
  const [tour, TourOn] = useState(false),
    [kind, Kind] = useState(""),
    [menu, Menu] = useState(false),
    [method, Pay] = useState("Card"),
    [breakfast, Bf] = useState(false),
    [pickup, Pu] = useState(false),
    [until, Until] = useState(0),
    [guest, Guest] = useState(""),
    [requests, Requests] = useState(""),
    [receipt, Receipt] = useState<Trip>(),
    [sub, Sub] = useState(false),
    [tab, Tab] = useState("Overview");
  const [credit, chooseCredit] = useState("");
  const [service, selectService] = useState(0);
  const portable =
    typeof window !== "undefined" && Boolean((window as any).smartStayPreview);
  const [sort, order] = useState("Recommended"),
    [available, onlyAvailable] = useState(false),
    [near, locate] = useState<number[]>(),
    [chat, historySet] = useState<string[]>([]),
    [budget, setBudget] = useState(0),
    [matchPerk, setMatchPerk] = useState("");
  const entered = useRef(false);
  useTourLog(modal === "details" && tour ? hotel?.id : undefined, room);
  useEffect(() => {
    if (!data || entered.current) return;
    entered.current = true;
    const q = new URLSearchParams(location.search);
    const h = data.hotels.find((x) => x.id === Number(q.get("stay")));
    if (h) {
      if (q.has("contact")) {
        if (data.email) location.replace("/hotels/" + h.id + "/#requests");
        else auth("contact-" + h.id);
        return;
      }
      open(h, q.has("tour"));
      const requested = q.get("room");
      if (requested && rooms.includes(requested)) R(requested);
      selectService(Number(q.get("extra")) || 0);
    }
  }, [data]);
  const dialog = useRef<HTMLDialogElement>(null);
  async function refresh() {
    const response = await fetch("/api/", {
      cache: "no-store",
      credentials: "same-origin",
    });
    const r: Data = await response.json();
    if (!response.ok) throw Error("Server unavailable");
    if (!Array.isArray(r.services)) {
      E("The booking service returned incomplete data.");
      return;
    }
    set(r);
    if (!arrival) {
      A(add(r.today, 7));
      D(add(r.today, 10));
    }
  }
  useEffect(() => {
    refresh().catch(() => E("The booking service is temporarily unavailable."));
  }, []);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [modal]);
  function show(m: string) {
    if (modal === "checkout" && m !== "done" && m !== "checkout")
      post("release");
    Menu(false);
    E("");
    P(m);
  }
  async function post(
    action: string,
    body: object = {},
    next = (r: any) => {},
  ) {
    if (data?.catalogOnly) {
      location.assign("/demo.html");
      return;
    }
    B(true);
    E("");
    try {
      const token =
        document.cookie
          .split("; ")
          .find((x) => x.startsWith("csrftoken="))
          ?.split("=")[1] || "";
      const r = await (
        await fetch("/api/", {
          method: "POST",
          credentials: "same-origin",
          headers: { "X-CSRFToken": token, "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...body }),
        })
      ).json();
      if (r.error) E(r.error);
      else {
        await refresh();
        next(r);
      }
    } catch {
      E("Connection interrupted. Check My trips before retrying.");
    } finally {
      B(false);
    }
  }
  if (!data)
    return (
      <main>
        <h2>Smart Stay</h2>
        <p>{error || "Opening Smart Stay…"}</p>
        {error && (
          <div className="row">
            <button className="solid" onClick={() => location.reload()}>
              Retry
            </button>
            <a href="/demo.html">Open interactive demo</a>
          </div>
        )}
      </main>
    );
  const t = (a: string, b: string) => (fr ? b : a);
  const money = (n: number) =>
    new Intl.NumberFormat(fr ? "fr-FR" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n * ({ USD: 1, EUR: 0.92, NGN: 1500 }[currency] || 1));
  const extras = data.services.filter(
    (x) => x.hotel === hotel?.id && x.price > 0,
  );
  const selected = extras.find((x) => x.id === service);
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000,
    idx = rooms.indexOf(room),
    rate = (hotel?.rate || 0) + fees[idx],
    deal = [1, 5].includes(hotel?.id),
    subtotal =
      (selected?.price || 0) +
      (rate + (breakfast ? 15 : 0)) * nights +
      (pickup ? 30 : 0) -
      (deal ? 20 : 0);
  const loyalty = data.returning.includes(hotel?.id)
    ? Math.floor(subtotal / 20)
    : 0;
  const credits = data.vouchers.filter(
    (x) => x.hotel === hotel?.id && x.value <= subtotal - loyalty,
  );
  const voucher = credits.find((x) => x.code === credit);
  const total = subtotal - loyalty - (voucher?.value || 0);
  const unavailable = (h: Hotel, x: string) =>
    data.inventory.some(
      (i) =>
        i.hotel === h.id &&
        i.room === x &&
        i.arrival < departure &&
        i.departure > arrival,
    ) ||
    (x === "Classic" && guests > 2);
  const properties = data.hotels;
  const flagship = properties.find((h) => h.featured) || properties[0];

  function open(h: Hotel, virtual = false) {
    chooseCredit("");
    selectService(0);
    TourOn(virtual);
    Bf(false);
    Pu(false);
    Pay("Card");
    Guest(data.name);
    Requests("");
    H(h);
    I(h.photo);
    R(rooms.find((x) => !unavailable(h, x)) || "Suite");
    F(crypto.randomUUID());
    show("details");
  }
  function auth(next: string) {
    if (data?.catalogOnly) {
      location.assign("/demo.html");
      return;
    }
    J(next);
    show("login");
  }
  function nav(m: string) {
    if (m === "Planner") {
      show(m);
      return;
    }
    if (m === "My trips" && !data?.email) {
      auth("trips");
      return;
    }
    if (m === "Explore") {
      order("Recommended");
      onlyAvailable(false);
      V(false);
      T(false);
    }
    M(m);
    Menu(false);
    Kind("");
    C("");
    Q(0);
    S(0);
    K("");
    show("");
    if (m === "Explore") {
      window.scrollTo(0, 0);
      C("");
      Q(0);
      S(0);
      K("");
    } else document.getElementById("results")?.scrollIntoView();
  }
  function browse(c = "", k = "") {
    M("Explore");
    C(c);
    Kind(k);
    Q(0);
    S(0);
    K("");
    setTimeout(() => document.getElementById("results")?.scrollIntoView(), 30);
  }
  function checkout() {
    post(
      "hold",
      { ref, hotel: hotel.id, arrival, departure, room, guests },
      (r) => {
        Until(Date.parse(r.expires));
        show("checkout");
      },
    );
  }
  function paymentStatus(b: Trip) {
    return b.cancelled
      ? b.method === "Pay at hotel"
        ? "Cancelled"
        : "Reversed"
      : b.method === "Pay at hotel"
        ? "Due on arrival"
        : "Paid";
  }
  function distance(h: Hotel) {
    if (!near) return 0;
    const rad = Math.PI / 180;
    return (
      12742 *
      Math.asin(
        Math.sqrt(
          Math.sin(((h.lat - near[0]) * rad) / 2) ** 2 +
            Math.cos(near[0] * rad) *
              Math.cos(h.lat * rad) *
              Math.sin(((h.lng - near[1]) * rad) / 2) ** 2,
        ),
      )
    );
  }
  const list = data.hotels
    .filter(
      (h) =>
        (mode !== "Saved" || data.saved.includes(h.id)) &&
        (!city || city === h.city) &&
        (!kind || types[h.id - 1] === kind) &&
        (price === 0 || h.rate <= price) &&
        h.score >= score &&
        h.perks.includes(perk) &&
        (!available || rooms.some((r) => !unavailable(h, r))),
    )
    .sort((a, b) =>
      sort === "Price"
        ? a.rate - b.rate
        : sort === "Rating"
          ? b.score - a.score
          : sort === "Nearest"
            ? distance(a) - distance(b)
            : 0,
    );
  const accountItems = [
    "Profile & settings",
    "My trips",
    "Saved",
    "Payment history",
    "Itineraries",
    "Notifications",
    "Help & FAQ",
    ...(data.desk ? ["Admin dashboard"] : []),
  ];
  const dates = (
    <>
      <label>
        <span>
          <CalendarDays />
          {t("Check in", "Arrivée")}
        </span>
        <input
          type="date"
          min={data.today}
          value={arrival}
          onChange={(e) => {
            const s = e.target.value;
            if (s && s >= data.today) {
              A(s);
              D(add(s, 3));
            }
          }}
        />
      </label>
      <label>
        <span>
          <CalendarDays />
          {t("Check out", "Départ")}
        </span>
        <input
          type="date"
          min={add(arrival, 1)}
          max={add(arrival, 30)}
          value={departure}
          onChange={(e) => {
            if (e.target.value > arrival && e.target.value <= add(arrival, 30))
              D(e.target.value);
          }}
        />
      </label>
      <label>
        <span>
          <Users />
          {t("Guests", "Voyageurs")}
        </span>
        <select
          value={guests}
          onChange={(e) => {
            G(+e.target.value);
            if (+e.target.value > 2) R("Suite");
          }}
        >
          {[1, 2, 3, 4].map((i) => (
            <option key={i} value={i}>
              {i}{" "}
              {t(
                i === 1 ? "guest" : "guests",
                i === 1 ? "voyageur" : "voyageurs",
              )}
            </option>
          ))}
        </select>
      </label>
    </>
  );
  const destination = (
    <label>
      <span>
        <MapPin />
        {t("Destination", "Destination")}
      </span>
      <select
        value={city}
        onChange={(e) => {
          C(e.target.value);
          Y("");
        }}
      >
        <option value="">{t("Anywhere", "Partout")}</option>
        {Object.keys(ideas).map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  const place = city || "Lagos";
  const matches = properties
    .filter(
      (h) =>
        h.city === place &&
        h.perks.toLowerCase().includes(matchPerk.toLowerCase()),
    )
    .map((h) => {
      const i = rooms.findIndex((r) => !unavailable(h, r));
      return {
        h,
        i,
        total: (h.rate + fees[i]) * nights - ([1, 5].includes(h.id) ? 20 : 0),
      };
    })
    .filter((x) => x.i >= 0 && (!budget || x.total <= budget))
    .sort((a, b) => a.total - b.total);
  function ask(input: string) {
    const q = preferences(input, Object.keys(ideas), {
      city: place,
      guests,
      nights,
      budget,
      perk: matchPerk,
    });
    if (q.guests < 1 || q.guests > 4 || q.nights < 1 || q.nights > 30) {
      E("Choose 1–4 guests and 1–30 nights.");
      return;
    }
    E("");
    C(q.city);
    G(q.guests);
    D(add(arrival, q.nights));
    setBudget(q.budget);
    setMatchPerk(q.perk);
    const dialog = [...chat, input].slice(-5);
    historySet(dialog);
    W("");
    const activities = [...(ideas[q.city] || [])].sort(
      (a, b) =>
        Number(/art|museum/i.test(input) && /art|museum/i.test(b)) -
        Number(/art|museum/i.test(input) && /art|museum/i.test(a)),
    );
    const guide = activities
      .slice(0, q.nights)
      .map(
        (x, i) =>
          "Day " +
          (i + 1) +
          " · " +
          x +
          (/food|dining/i.test(input) ? " and try a local restaurant." : ""),
      )
      .join("\n");
    Y(
      guide +
        (q.nights > 3
          ? "\nDays 4–" +
            q.nights +
            " · Free time for local exploration and rest."
          : ""),
    );
    if (data!.ai && data!.email)
      post(
        "plan",
        { prompt: JSON.stringify({ ...q, arrival, conversation: dialog }) },
        (r) => Y(r.plan),
      );
  }

  return (
    <>
      <div className="reviewBar">
        {data.catalogOnly && (
          <a style={{ color: "white" }} href="/demo.html">
            Read-only catalogue · Try simulated checkout & admin ↗
          </a>
        )}
        {portable
          ? "Interactive demo · Sample data resets on reload"
          : "Booking demo · No real charges"}
        <button onClick={() => show("Planner")}>Trip planner</button>
        {data.desk && (
          <button onClick={() => show("Admin dashboard")}>
            Admin dashboard
          </button>
        )}
        {portable && (
          <button onClick={() => location.reload()}>Reset demo</button>
        )}
      </div>
      <header>
        <button className="brand" onClick={() => nav("Explore")}>
          SMART STAY
        </button>
        <nav>
          {["Explore", "Saved", "My trips", "Planner"].map((x, i) => (
            <button
              key={x}
              className={mode === x ? "active" : ""}
              onClick={() => nav(x)}
            >
              {i === 3 && <Sparkles />}
              {fr ? ["Explorer", "Favoris", "Mes voyages", "Planifier"][i] : x}
            </button>
          ))}
        </nav>
        <div className="row">
          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => U(e.target.value)}
          >
            <option>USD</option>
            <option>EUR</option>
            <option>NGN</option>
          </select>
          <button onClick={() => L(!fr)}>{fr ? "FR" : "EN"}</button>
          {data.email ? (
            <div className="account">
              <button
                className="solid"
                aria-label="Account menu"
                aria-expanded={menu}
                onClick={() => Menu(!menu)}
              >
                {(data.name || data.email)[0].toUpperCase()} ···
              </button>
              {menu && (
                <>
                  <button
                    aria-label="Dismiss"
                    className="dismiss"
                    onClick={() => Menu(false)}
                  />
                  <aside>
                    <b>{data.name || data.email}</b>
                    {accountItems.map((x) => (
                      <button
                        key={x}
                        onClick={() =>
                          ["My trips", "Saved"].includes(x) ? nav(x) : show(x)
                        }
                      >
                        {x}
                      </button>
                    ))}
                    {!portable && (
                      <button
                        onClick={() =>
                          post("logout", {}, () => {
                            Y("");
                            Receipt(undefined);
                            nav("Explore");
                          })
                        }
                      >
                        Sign out
                      </button>
                    )}
                  </aside>
                </>
              )}
            </div>
          ) : (
            <button className="solid" onClick={() => auth("")}>
              <UserRound />
              {data.catalogOnly ? "Try demo" : "Sign in"}
            </button>
          )}
        </div>
      </header>
      <main>
        {flagship && mode === "Explore" && (
          <Discovery
            fr={fr}
            map={() => {
              V(true);
              document.getElementById("results")?.scrollIntoView();
            }}
            plan={() => show("Planner")}
            tour={() => open(flagship, true)}
          />
        )}
        <div id="reserve" className="search">
          {destination}
          {dates}
          <button
            className="solid"
            onClick={() => {
              M("Explore");
              Kind("");
              onlyAvailable(true);
              T(true);
              document.getElementById("results")?.scrollIntoView();
            }}
          >
            <Search />
            {t("Search", "Rechercher")}
          </button>
        </div>
        <div id="results" className="bar">
          <h2>
            {mode === "My trips"
              ? t("My trips", "Mes voyages")
              : mode === "Saved"
                ? t("Saved stays", "Favoris")
                : kind || city || t("Handpicked stays", "Notre sélection")}
          </h2>
          {mode !== "My trips" && (
            <div className="row">
              <button className="outline" onClick={() => T(!filters)}>
                <SlidersHorizontal />
                {t("Filters", "Filtres")}
              </button>
              <button className="outline" onClick={() => V(!map)}>
                <MapIcon />
                {map ? t("Hide map", "Masquer") : t("Map", "Carte")}
              </button>
            </div>
          )}
        </div>
        {!modal && error && <p role="alert">{error}</p>}
        {mode === "My trips" ? (
          <>
            {!data.trips.length && <p>No reservations yet.</p>}
            {data.trips.map((b) => (
              <article key={b.ref}>
                <h3>
                  {b.hotel__name} · {b.room} · {money(b.total)}
                </h3>
                <p>
                  {b.arrival} → {b.departure} · {b.guests} guests
                </p>
                <p>
                  {b.ref} · {b.cancelled ? "Cancelled" : "Confirmed (demo)"}
                </p>
                <button
                  className="outline"
                  onClick={() => {
                    Receipt(b);
                    show("Receipt");
                  }}
                >
                  View receipt
                </button>
                {!b.cancelled && (
                  <button
                    className="outline"
                    disabled={busy}
                    onClick={() =>
                      confirm("Cancel this reservation?") &&
                      post("cancel", { ref: b.ref })
                    }
                  >
                    Cancel reservation
                  </button>
                )}
              </article>
            ))}
          </>
        ) : (
          <>
            {filters && (
              <article className="row">
                <label>
                  Sort by
                  <select value={sort} onChange={(e) => order(e.target.value)}>
                    <option>Recommended</option>
                    <option value="Price">Lowest rate</option>
                    <option value="Rating">Top rated</option>
                    {near && <option>Nearest</option>}
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={available}
                    onChange={(e) => onlyAvailable(e.target.checked)}
                  />
                  Available only
                </label>
                <button
                  className="outline"
                  onClick={() =>
                    navigator.geolocation
                      ? navigator.geolocation.getCurrentPosition(
                          (p) => {
                            locate([p.coords.latitude, p.coords.longitude]);
                            order("Nearest");
                            C("");
                            V(true);
                            E("");
                          },
                          () =>
                            E(
                              "Location unavailable. Select a destination instead.",
                            ),
                          { timeout: 8000 },
                        )
                      : E("Choose a destination instead.")
                  }
                >
                  Nearest to me
                </button>
                <label>
                  Max base rate · {price ? money(price) : "Any"}
                  <input
                    type="range"
                    min={21}
                    max={Math.max(250, ...properties.map((h) => h.rate))}
                    value={
                      price || Math.max(250, ...properties.map((h) => h.rate))
                    }
                    onChange={(e) => Q(+e.target.value)}
                  />
                </label>
                <select value={perk} onChange={(e) => K(e.target.value)}>
                  <option value="">All amenities</option>
                  {["Pool", "Spa", "Gym", "Breakfast", "Beach", "Terrace"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
                <select value={score} onChange={(e) => S(+e.target.value)}>
                  <option value="0">All ratings</option>
                  <option value="4.8">4.8+</option>
                  <option value="4.9">4.9+</option>
                </select>
              </article>
            )}
            {!list.length && (
              <p>
                No matching stays.{" "}
                <button className="outline" onClick={() => nav("Explore")}>
                  Explore all
                </button>
              </p>
            )}
            {map && !!list.length && (
              <Atlas hotels={list} open={open} money={money} />
            )}
            <div className="grid">
              {(mode === "Explore" && !city && !kind && !filters && !map
                ? list.slice(0, 4)
                : list
              ).map((h) => (
                <div className="card" key={h.id}>
                  <button className="cover" onClick={() => open(h)}>
                    <small className="badge">3D tour</small>
                    <img alt={h.name} src={"/" + h.photo + ".jpg"} />
                  </button>
                  <button
                    className="heart"
                    aria-label={"Save " + h.name}
                    disabled={busy}
                    onClick={() =>
                      data.email
                        ? post("save", {
                            hotel: h.id,
                            value: !data.saved.includes(h.id),
                          })
                        : auth("")
                    }
                  >
                    <Heart
                      fill={data.saved.includes(h.id) ? "#df614b" : "none"}
                    />
                  </button>
                  <div className="bar">
                    <a
                      className="propertyLink"
                      onClick={(e) => {
                        if (portable) {
                          e.preventDefault();
                          open(h);
                        }
                      }}
                      href={"/hotels/" + h.id + "/"}
                    >
                      {h.name} ↗
                    </a>
                    <span>
                      <Star fill="#edaa43" color="#edaa43" />
                      {h.score}
                    </span>
                  </div>
                  <p>
                    {h.area}, {h.city}
                    {near && sort === "Nearest"
                      ? " · " + distance(h).toFixed(1) + " km"
                      : ""}
                  </p>
                  <b>{money(h.rate + (guests > 2 ? 55 : 0))}</b> /{" "}
                  {t("night", "nuit")}
                </div>
              ))}
            </div>
          </>
        )}
        {mode === "Explore" && (
          <>
            {!city && !kind && !map && !filters && (
              <button className="outline center" onClick={() => T(true)}>
                Show all {properties.length} stays ↓
              </button>
            )}
            <div className="block">
              <small>THE DESTINATION EDIT</small>
              <h2>Where to next?</h2>
              <div className="cities">
                {[1, 9, 11, 2, 10, 12].map((id) => {
                  const h = properties.find((x) => x.id === id);
                  return (
                    h && (
                      <button key={id} onClick={() => browse(h.city)}>
                        <img
                          loading="lazy"
                          src={"/" + h.photo + ".jpg"}
                          alt=""
                        />
                        <strong>{h.city} →</strong>
                      </button>
                    )
                  );
                })}
              </div>
            </div>
            <div className="block">
              <h2>Stay your way</h2>
              <div className="tools">
                {Array.from(new Set(types)).map((x) => (
                  <button key={x} onClick={() => browse("", x)}>
                    {x}s →
                  </button>
                ))}
              </div>
            </div>
            {!portable && flagship && mode === "Explore" && (
              <Collection
                hotel={flagship}
                managed={data.managed}
                hotels={properties}
                services={data.services}
                money={money}
              />
            )}
            <div className="feature">
              <div>
                <small>SMART STAY VIRTUAL STAY</small>
                <h2>Take a look inside.</h2>
                <p>
                  Check the view from the balcony. Switch on the evening lights.
                  Tour a room at our featured hotel, {flagship?.name}.
                </p>
                <button className="solid" onClick={() => open(flagship, true)}>
                  Step inside in 3D →
                </button>
              </div>
              <img
                loading="lazy"
                alt="Bedroom"
                src="/1505693416388-ac5ce068fe85.jpg"
              />
            </div>
            {["Exclusive deals", "The luxury collection"].map((title, i) => (
              <div className="block" key={title}>
                <h2>{title}</h2>
                <div className="pair">
                  {properties
                    .filter((h) => (i ? [4, 9] : [1, 5]).includes(h.id))
                    .map((h) => (
                      <button key={h.id} onClick={() => open(h)}>
                        <img
                          alt=""
                          loading="lazy"
                          src={"/" + h.photo + ".jpg"}
                        />
                        <div>
                          <b>{h.name} →</b>
                          <p>
                            {h.city} ·{" "}
                            {i
                              ? "From " + money(h.rate) + " / night"
                              : money(20) + " off your stay at checkout"}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
                {!i && (
                  <div className="planner">
                    <small>SMART STAY TRIP PLANNER</small>
                    <h2>A few days away, your way.</h2>
                    <button className="solid" onClick={() => show("Planner")}>
                      <Sparkles />
                      {data.ai ? "Plan with AI" : "Build a three-day itinerary"}
                    </button>
                  </div>
                )}
              </div>
            ))}
            <div className="block">
              <h2>Why book with Smart Stay?</h2>
              <div className="three">
                {[
                  [
                    "See your room",
                    "Compare layouts and views before choosing a room number.",
                  ],
                  [
                    "Time to decide",
                    "Your room stays on hold for ten minutes at checkout.",
                  ],
                  [
                    "Know the total",
                    "Review each extra and your final price before confirming.",
                  ],
                ].map(([a, b]) => (
                  <article key={a}>
                    <h3>{a}</h3>
                    <p>{b}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="block">
              <small>SAMPLE REVIEWS</small>
              <h2>Guest notes</h2>
              <div className="three">
                {[
                  "“We chose the suite for the lounge. It gave us space to unwind after a long day in Lagos.”",
                  "“The balcony was the first place I went every morning in Bali.”",
                  "“Breakfast on the terrace was my favourite part of Marrakech.”",
                ].map((x) => (
                  <blockquote key={x}>{x}</blockquote>
                ))}
              </div>
            </div>
            <div className="block" id="faq">
              <h2>Frequently asked questions</h2>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
            <div className="feature news">
              <div>
                <h2>Postcards from Smart Stay</h2>
                <p>
                  Preview our travel newsletter signup. Use a test email. No
                  emails are sent.
                </p>
              </div>
              {sub ? (
                <b>Saved to the demo list ✓</b>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    post(
                      "subscribe",
                      Object.fromEntries(new FormData(e.currentTarget)),
                      () => Sub(true),
                    );
                  }}
                >
                  <input
                    aria-label="Newsletter email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    required
                  />
                  <button disabled={busy} className="solid">
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </>
        )}
        <footer>
          <div className="three">
            <div>
              <b className="brand">Smart Stay</b>
              <p>Find your kind of escape.</p>
            </div>
            <div>
              <b>Discover</b>
              <button onClick={() => nav("Explore")}>Explore stays</button>
              <button onClick={() => show("Planner")}>Trip planner</button>
              <button onClick={() => open(flagship, true)}>Virtual stay</button>
            </div>
            <div>
              <b>Support</b>
              <button onClick={() => nav("My trips")}>Manage booking</button>
              <button onClick={() => show("Help & FAQ")}>Help & FAQ</button>
              <button onClick={() => show("Privacy")}>
                Demo terms & privacy
              </button>
            </div>
          </div>
          <p>© Smart Stay</p>
        </footer>
      </main>
      <dialog
        className={
          ["details", "Admin dashboard", "checkout"].includes(modal)
            ? "wide"
            : ""
        }
        ref={dialog}
        onCancel={() => show("")}
      >
        <button className="close" aria-label="Close" onClick={() => show("")}>
          <X />
        </button>
        {["login", "register"].includes(modal) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              post(
                modal,
                Object.fromEntries(new FormData(e.currentTarget)),
                () =>
                  pending.startsWith("contact-")
                    ? location.assign(
                        "/hotels/" + Number(pending.slice(8)) + "/#requests",
                      )
                    : pending === "hold"
                      ? (show("details"), checkout())
                      : pending === "trips"
                        ? nav("My trips")
                        : show(pending),
              );
            }}
          >
            <h2>{modal === "login" ? "Sign in" : "Create account"}</h2>
            <p>Demo only. Use a test email and a unique password.</p>
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              required
            />
            <input
              name="password"
              placeholder="Password (8+ characters)"
              type="password"
              minLength={8}
              required
            />
            <button disabled={busy} className="solid">
              Continue
            </button>
            <button
              type="button"
              onClick={() => show(modal === "login" ? "register" : "login")}
            >
              {modal === "login" ? "Create account" : "Sign in instead"}
            </button>
          </form>
        )}
        {accountItems.includes(modal) && <h2>{modal}</h2>}
        {modal === "Privacy" && (
          <>
            <h2>Demo terms & privacy</h2>
            <p>
              Use fictional information. Accounts, bookings and newsletter
              entries are stored in the demo database. Map tiles come from
              OpenStreetMap. If configured, Ask AI sends your request and travel
              dates to OpenAI. No real reservations or financial transactions
              are made.
            </p>
          </>
        )}
        {modal === "Help & FAQ" &&
          faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        {modal === "Profile & settings" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              post(
                "profile",
                Object.fromEntries(new FormData(e.currentTarget)),
                () => show(""),
              );
            }}
          >
            <p>{data.email}</p>
            <input
              placeholder="Display name"
              name="name"
              defaultValue={data.name}
            />
            <label className="row">
              <input
                style={{ width: "auto" }}
                type="checkbox"
                name="alerts"
                defaultChecked={data.prefs?.alerts ?? true}
              />
              Show reservation notifications
            </label>
            <button className="solid">Save settings</button>
          </form>
        )}
        {modal === "Itineraries" && (
          <>
            {data.prefs?.plans.map((x, i) => (
              <article style={{ whiteSpace: "pre-wrap" }} key={i}>
                {x}
              </article>
            ))}
            <button className="solid" onClick={() => show("Planner")}>
              Plan a trip
            </button>
          </>
        )}
        {modal === "Notifications" &&
          (data.prefs?.alerts === false ? (
            <p>Notifications disabled in settings.</p>
          ) : data.trips.length ? (
            data.trips.map((b) => (
              <article key={b.ref}>
                {b.hotel__name} · {b.arrival} ·{" "}
                {b.cancelled
                  ? "Reservation cancelled"
                  : "Reservation confirmed"}
              </article>
            ))
          ) : (
            <p>No updates yet.</p>
          ))}
        {modal === "Payment history" && (
          <>
            {!data.trips.length && <p>No transactions yet.</p>}
            {data.trips.map((b) => (
              <article key={b.ref}>
                <b>
                  {b.hotel__name} · {money(b.total)}
                </b>
                <p>
                  {b.method} · {paymentStatus(b)} (demo)
                </p>
                <button
                  className="outline"
                  onClick={() => {
                    Receipt(b);
                    show("Receipt");
                  }}
                >
                  View receipt
                </button>
              </article>
            ))}
          </>
        )}
        {modal === "Receipt" && receipt && (
          <div id="receipt">
            <h2>Smart Stay · Receipt</h2>
            <h3>
              {receipt.hotel__name} · {receipt.room}{" "}
              {numbers[rooms.indexOf(receipt.room)]}
            </h3>
            <p>
              {receipt.extras?.service && (
                <span>
                  {receipt.extras.service} ·{" "}
                  {money(receipt.extras.service_price)}
                </span>
              )}
              {receipt.extras?.guest} · {receipt.guests} guests
            </p>
            <p>
              {receipt.arrival} → {receipt.departure}
            </p>
            <p>
              {receipt.method} · {paymentStatus(receipt)} · USD {receipt.total}
            </p>
            <QRCodeSVG value={receipt.ref} />
            <p>{receipt.ref}</p>
            <p>Demo only · No funds transferred</p>
            <button className="solid" onClick={() => window.print()}>
              Print / Save PDF
            </button>
          </div>
        )}
        {modal === "Admin dashboard" && data.desk && (
          <>
            <div className="tools">
              {["Overview", "Reservations", "Customers", "Transactions"].map(
                (x) => (
                  <button
                    className={tab === x ? "active" : ""}
                    key={x}
                    onClick={() => Tab(x)}
                  >
                    {x}
                  </button>
                ),
              )}
              {!portable && (
                <a href="/admin/stays/hotel/" target="_blank">
                  Manage hotels →
                </a>
              )}
            </div>
            {tab === "Overview" && (
              <>
                <div className="three">
                  {[
                    [
                      "Active bookings",
                      data.desk.filter((x) => !x.cancelled).length,
                    ],
                    [
                      "Simulated paid",
                      money(
                        data.desk.reduce(
                          (v, x) =>
                            v + (paymentStatus(x) === "Paid" ? x.total : 0),
                          0,
                        ),
                      ),
                    ],
                    [
                      "Cancellations",
                      data.desk.filter((x) => x.cancelled).length,
                    ],
                  ].map(([x, y]) => (
                    <article key={x}>
                      {x}
                      <h3>{y}</h3>
                    </article>
                  ))}
                </div>
                <h3>Booked value by hotel</h3>
                {properties.map((h) => {
                  const v = data.desk.reduce(
                    (n, b) =>
                      n +
                      (b.hotel__name === h.name && !b.cancelled ? b.total : 0),
                    0,
                  );
                  return (
                    v > 0 && (
                      <p key={h.id}>
                        {h.name} · {money(v)}
                        <progress
                          style={{ display: "block", width: "100%" }}
                          value={v}
                          max={data.desk.reduce(
                            (x, b) => x + (b.cancelled ? 0 : b.total),
                            0,
                          )}
                        />
                      </p>
                    )
                  );
                })}
                <h3>Recent activity</h3>
              </>
            )}
            {!data.desk.length && (
              <p>No bookings yet. Create a guest reservation to see it here.</p>
            )}
            {tab === "Customers"
              ? Array.from(new Set(data.desk.map((b) => b.user__email))).map(
                  (x) => (
                    <article key={x}>
                      {x} ·{" "}
                      {data.desk.filter((b) => b.user__email === x).length}{" "}
                      reservations
                    </article>
                  ),
                )
              : data.desk
                  .slice(0, tab === "Overview" ? 4 : undefined)
                  .map((b) => (
                    <article key={b.ref}>
                      <b>
                        {b.hotel__name} · {b.room} · {money(b.total)}
                      </b>
                      <p>
                        {b.user__email} · {b.arrival} → {b.departure}
                      </p>
                      <p>
                        {b.method} · {paymentStatus(b)} · {b.ref}
                      </p>
                      {!b.cancelled && tab === "Reservations" && (
                        <button
                          className="outline"
                          onClick={() =>
                            confirm("Cancel booking?") &&
                            post("cancel", { ref: b.ref })
                          }
                        >
                          Cancel booking
                        </button>
                      )}
                    </article>
                  ))}
          </>
        )}
        {modal === "Planner" && (
          <>
            <h2>{t("Trip planner", "Planifier mon voyage")}</h2>
            <small>
              {data.ai && data.email
                ? "AI ASSISTANT"
                : "LOCAL GUIDE · RULE-BASED"}
            </small>
            {destination}
            <p>
              Try a destination, nights, guests, one amenity and a total room
              budget in USD. Follow up to change them.
            </p>
            <button
              className="outline"
              onClick={() => ask("Lagos for 3 nights, 2 guests, under $600")}
            >
              Lagos · 3 nights · 2 guests · $600
            </button>
            {chat.length > 0 && (
              <div className="tripBubble" aria-live="polite">
                <strong>{chat.join(" → ")}</strong>
                {place} · {guests} guests · {arrival} → {departure}{" "}
                {budget ? " · USD " + budget : ""} {matchPerk}
                <p>{plan}</p>
                {matches.length === 0
                  ? "No matching room. Try ‘any price’ or ‘no preference’."
                  : matches.map(({ h, total, i }) => (
                      <button
                        key={h.id}
                        className="matchRow"
                        onClick={() => {
                          open(h);
                          R(rooms[i]);
                        }}
                      >
                        <img alt="" src={"/" + h.photo + ".jpg"} />
                        {h.name} · {rooms[i]}
                        <b>{money(total)} total →</b>
                      </button>
                    ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(prompt);
              }}
            >
              <input
                required
                maxLength={180}
                aria-label="Trip request"
                value={prompt}
                placeholder={
                  plan
                    ? "Try 4 nights or under $450"
                    : "Where would you like to go?"
                }
                onChange={(e) => W(e.target.value)}
              />
              <button className="solid" disabled={busy}>
                {busy ? "Planning…" : "Find stays & plan →"}
              </button>
            </form>
            {chat.length > 0 && (
              <button
                onClick={() => {
                  historySet([]);
                  Y("");
                  setBudget(0);
                  setMatchPerk("");
                  W("");
                }}
              >
                Clear preferences
              </button>
            )}
            {plan && (
              <button
                className="outline"
                onClick={() =>
                  data.email
                    ? post("saveplan", { plan: place + "\n" + plan }, () =>
                        show("Itineraries"),
                      )
                    : auth("Planner")
                }
              >
                Save itinerary
              </button>
            )}
          </>
        )}
        {modal === "details" && hotel && (
          <>
            {!portable && (
              <a className="propertyLink" href={"/hotels/" + hotel.id + "/"}>
                Discover the hotel & services ↗
              </a>
            )}
            <h2>{hotel.name}</h2>
            <p>
              {hotel.area}, {hotel.city} · ★ {hotel.score} · {hotel.perks}
            </p>
            <div className="tools">
              <button
                className={tour ? "active" : ""}
                onClick={() => TourOn(true)}
              >
                3D tour
              </button>
              {hotel.panorama && (
                <button
                  onClick={() => {
                    TourOn(false);
                    I("panorama");
                  }}
                >
                  360° view
                </button>
              )}
              {[
                hotel.photo,
                "1578683010236-d716f9a3f461",
                "1611892440504-42a792e24d32",
              ].map((x, i) => (
                <button
                  key={i}
                  className={!tour && photo === x ? "active" : ""}
                  onClick={() => {
                    TourOn(false);
                    I(x);
                  }}
                >
                  {["Property", "Bedroom", "Suite photo"][i]}
                </button>
              ))}
            </div>
            {tour ? (
              <Tour
                key={room}
                tone={hotel.accent}
                room={room}
                photo={
                  hotel.city === "Bali" && room !== "Classic"
                    ? "1507525428034-b723cf961d3e"
                    : hotel.photo
                }
              />
            ) : photo === "panorama" && hotel.panorama ? (
              <Panorama url={hotel.panorama} />
            ) : (
              <img
                className="large"
                src={"/" + photo + ".jpg"}
                alt={hotel.name}
              />
            )}
            <div className="row dates">{dates}</div>
            <details>
              <summary>Floor plan · Room {numbers[idx]}</summary>
              <div className="floor">
                <div>
                  {[2, 1, 0].map((i) => (
                    <button
                      key={i}
                      aria-pressed={i === idx}
                      onClick={() => {
                        R(rooms[i]);
                        TourOn(true);
                      }}
                    >
                      Level {numbers[i][0]} · {numbers[i]}
                    </button>
                  ))}
                </div>
                <div className="layout">
                  <div>Bath</div>
                  <div>Bedroom</div>
                  <div>{idx ? "Lounge" : "Entry"}</div>
                  <div>Balcony</div>
                </div>
              </div>
              <p>
                Illustrative layout · {rooms[idx]} ·{" "}
                {unavailable(hotel, room) ? "Unavailable" : "Available"}
              </p>
            </details>
            <h3>Choose your room · {nights} nights</h3>
            <div className="three rooms">
              {rooms.map((x, i) => (
                <button
                  key={x}
                  aria-pressed={room === x}
                  onClick={() => {
                    R(x);
                    TourOn(true);
                    dialog.current?.scrollTo({ top: 0 });
                  }}
                >
                  <b>
                    {numbers[i]} · {x}
                  </b>
                  <span>
                    Floor {numbers[i][0]} · {i ? 4 : 2} guests
                  </span>
                  <span>
                    {
                      [
                        "28 m² · Standard",
                        "46 m² · Lounge",
                        "62 m² · High floor",
                      ][i]
                    }
                  </span>
                  <b>{money(hotel.rate + fees[i])} / night</b>
                  <span>
                    {unavailable(hotel, x)
                      ? i === 0 && guests > 2
                        ? "Too small"
                        : "Unavailable"
                      : "Available"}
                  </span>
                </button>
              ))}
            </div>
            <div className="bar sticky">
              <b>
                #{numbers[idx]} ·{money(rate * nights - (deal ? 20 : 0))}
                {deal ? " · deal applied" : ""}
              </b>
              <button
                disabled={busy || unavailable(hotel, room)}
                className="solid"
                onClick={() => (data.email ? checkout() : auth("hold"))}
              >
                {busy
                  ? "Checking…"
                  : data.catalogOnly
                    ? "Open checkout demo"
                    : "Continue to checkout"}
              </button>
            </div>
          </>
        )}
        {modal === "checkout" && hotel && (
          <>
            <h2>Checkout</h2>
            <Countdown until={until} />
            <p>
              {hotel.name} · {room} {numbers[idx]} · {guests} guests
              <br />
              {arrival} → {departure}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                post(
                  "book",
                  {
                    hotel: hotel.id,
                    room,
                    arrival,
                    departure,
                    guests,
                    ref,
                    total,
                    method,
                    guest,
                    requests,
                    breakfast,
                    pickup,
                    voucher: voucher?.code,
                    service: selected?.id,
                    deal,
                  },
                  () => show("done"),
                );
              }}
            >
              <label>
                Guest name
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={100}
                  placeholder="Use a test name"
                  value={guest}
                  onChange={(e) => Guest(e.target.value)}
                />
              </label>
              <textarea
                maxLength={300}
                placeholder="Special requests (optional)"
                value={requests}
                onChange={(e) => Requests(e.target.value)}
              />
              <label className="row">
                <input
                  type="checkbox"
                  checked={breakfast}
                  onChange={(e) => Bf(e.target.checked)}
                />
                Breakfast · {money(15)} per night
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={pickup}
                  onChange={(e) => Pu(e.target.checked)}
                />
                Airport pickup · {money(30)}
              </label>
              {extras.length > 0 && (
                <label>
                  Enhance your stay · optional, once per booking
                  <select
                    value={selected?.id || 0}
                    onChange={(e) => selectService(Number(e.target.value))}
                  >
                    <option value={0}>Room only</option>
                    {extras.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title} · {money(x.price)}
                      </option>
                    ))}
                  </select>
                  {selected?.description}
                </label>
              )}
              {credits.length > 0 && (
                <label>
                  Stay credit
                  <select
                    value={voucher?.code || ""}
                    onChange={(e) => chooseCredit(e.target.value)}
                  >
                    <option value="">Save for later</option>
                    {credits.map((v) => (
                      <option key={v.code} value={v.code}>
                        {money(v.value)} · {v.code.slice(0, 6)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <h3>Payment method</h3>
              <div className="tools methods">
                {[
                  "Card",
                  "Bank transfer",
                  "Mobile money",
                  "PayPal",
                  "Apple Pay",
                  "Google Pay",
                  "Pay at hotel",
                ].map((x) => (
                  <button
                    type="button"
                    aria-pressed={method === x}
                    key={x}
                    onClick={() => Pay(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <p>
                {method === "Card"
                  ? "Demo Visa •••• 4242"
                  : method === "Pay at hotel"
                    ? "Balance due at check-in"
                    : method + " · simulated approval"}{" "}
                · No real charges
              </p>
              <article>
                {money(rate)} × {nights} nights{" "}
                {breakfast && <p>Breakfast +{money(15 * nights)}</p>}
                {selected && (
                  <p>
                    {selected.title} +{money(selected.price)}
                  </p>
                )}
                {pickup && <p>Pickup +{money(30)}</p>}
                {loyalty > 0 && <p>Returning guest · 5% −{money(loyalty)}</p>}
                {voucher && <p>Stay credit −{money(voucher.value)}</p>}
                {deal && <p>Exclusive offer −{money(20)}</p>}
                <h3>
                  Total {money(total)}{" "}
                  {currency !== "USD" ? " (USD " + total + ")" : ""}
                </h3>
              </article>
              <div className="bar sticky">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => show("details")}
                >
                  Edit room
                </button>
                <button disabled={busy} className="solid">
                  {busy
                    ? "Processing…"
                    : method === "Pay at hotel"
                      ? "Reserve now"
                      : "Simulate payment · " + money(total)}
                </button>
              </div>
            </form>
          </>
        )}
        {modal === "done" && (
          <>
            <CheckCircle2 />
            <h2>Booking confirmed</h2>
            <p>
              {hotel?.name} · {arrival} → {departure}
            </p>
            <p>Demo reference {ref}</p>
            <details>
              <summary>Preview email & WhatsApp updates</summary>
              <h3>Email · Reservation confirmed</h3>
              <p>
                {guest}, your {room} at {hotel?.name} is reserved for {guests}{" "}
                guests. {arrival} – {departure}. Total {money(total)}.
              </p>
              <h3>WhatsApp · Preview only</h3>
              <p>
                Smart Stay · {hotel?.name} · Check in {arrival}. Your booking ID
                is {ref}.
              </p>
              <small>Simulated messages · No WhatsApp sent</small>
            </details>
            <button className="solid" onClick={() => nav("My trips")}>
              View my trips
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </>
  );
}
