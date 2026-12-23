import { createRoot } from "react-dom/client";
import Home from "../app/page";
import catalog from "./fixtures.json";
import "./base.css";
import "leaflet/dist/leaflet.css";

const day = (n: number) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const email = "guest@example.invalid";
const model: any = {
  ...catalog,
  today: day(0),
  name: "Alex",
  email,
  prefs: { alerts: true, plans: [] },
  saved: [],
  managed: [],
  vouchers: [],
  returning: [],
  inventory: [],
  trips: [],
  staff: false,
  ai: false,
  desk: [],
};
model.desk = catalog.hotels
  .slice(0, 3)
  .map((h, i) => ({
    ref: "SAMPLE-00" + (i + 1),
    hotel: h.id,
    hotel__name: h.name,
    user__email: "traveller" + i + "@example.invalid",
    room: "Suite",
    arrival: day(20 + i),
    departure: day(22 + i),
    guests: 2,
    method: "Card",
    total: 2 * (h.rate + 55),
    cancelled: i === 2,
    created: day(-i),
    extras: {},
  }));
let hold: any;
const reply = (body: any) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
export async function previewApi(_url: string, options: any = {}) {
  model.inventory = model.desk.filter((x: any) => !x.cancelled);
  if (!options.body) return reply(model);
  const b = JSON.parse(options.body);
  const hotel = catalog.hotels.find((x) => x.id === b.hotel);
  const nights = (Date.parse(b.departure) - Date.parse(b.arrival)) / 86400000;
  switch (b.action) {
    case "save":
      model.saved = b.value
        ? [...new Set([...model.saved, b.hotel])]
        : model.saved.filter((id: number) => id !== b.hotel);
      break;
    case "saveplan":
      model.prefs.plans.unshift(b.plan);
      break;
    case "profile":
      model.name = b.name;
      model.prefs.alerts = b.alerts;
      break;
    case "cancel": {
      const item = model.desk.find((x: any) => x.ref === b.ref);
      if (item) item.cancelled = true;
      break;
    }
    case "release":
      hold = null;
      break;
    case "hold":
    case "book": {
      if (
        !hotel ||
        !(nights >= 1 && nights <= 30) ||
        b.arrival < day(0) ||
        b.guests > (b.room === "Classic" ? 2 : 4)
      )
        return reply({ error: "Check dates and room capacity." });
      if (
        model.inventory.some(
          (x: any) =>
            x.hotel === b.hotel &&
            x.room === b.room &&
            x.arrival < b.departure &&
            x.departure > b.arrival,
        )
      )
        return reply({ error: "Room unavailable. Please choose another." });
      if (b.action === "hold") {
        hold = { ...b, expires: new Date(Date.now() + 600000).toISOString() };
        return reply(hold);
      }
      if (
        !hold ||
        Date.parse(hold.expires) <= Date.now() ||
        ["ref", "room", "hotel", "arrival", "departure"].some(
          (k) => hold[k] !== b[k],
        )
      )
        return reply({ error: "Return to room selection and try again." });
      const experience = catalog.services.find(
        (x) => x.hotel === b.hotel && x.id === b.service,
      );
      const item = {
        ...b,
        hotel__name: hotel.name,
        user__email: email,
        created: new Date().toISOString(),
        cancelled: false,
        extras: {
          guest: b.guest,
          requests: b.requests,
          service: experience?.title,
          service_price: experience?.price,
        },
      };
      model.trips.unshift(item);
      model.desk.unshift(item);
      hold = null;
      return reply({ ref: b.ref });
    }
    case "subscribe":
      break;
    default:
      return reply({ error: "Use the full application for this operation." });
  }
  return reply({ ok: true });
}
(window as any).smartStayPreview = true;
createRoot(document.getElementById("root")!).render(<Home />);
