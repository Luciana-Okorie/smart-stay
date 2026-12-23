import { useState } from "react";
import "./showcase.css";

export function Showcase({
  hotel,
  tour,
  fr,
}: {
  hotel: {
    id: number;
    photo: string;
    name: string;
    area: string;
    city: string;
  };
  tour: () => void;
  fr: boolean;
}) {
  const [index, change] = useState(0);
  const base = "/hotels/" + hotel.id + "/";
  const slides = [
    [
      hotel.photo,
      hotel.name,
      hotel.area + " · " + hotel.city,
      fr ? "Découvrir l’hôtel" : "Discover the hotel",
      base,
    ],
    [
      "1611892440504-42a792e24d32",
      fr ? "La suite Sky" : "The Sky Suite",
      hotel.name + " · 501",
      fr ? "Voir la suite" : "Explore the suite",
      base + "rooms/sky/",
    ],
    [
      "1578683010236-d716f9a3f461",
      fr ? "La suite" : "The Suite",
      hotel.name + " · 301",
      fr ? "Voir la suite" : "Explore the suite",
      base + "rooms/suite/",
    ],
  ];
  const [photo, title, place, cta, href] = slides[index];
  return (
    <div className="showcase">
      <div className="houseMenu">
        <a href={base + "#rooms"}>{fr ? "Chambres" : "Rooms & suites"}</a>
        <a href={base + "#dining"}>{fr ? "Restaurant" : "Dining"}</a>
        <a href={base + "#wellness"}>{fr ? "Bien-être" : "Wellness"}</a>
        <a href={base + "#events"}>{fr ? "Événements" : "Weddings & events"}</a>
        <a href="#experiences">Experiences</a>
        <a href={base + "#requests"}>Concierge</a>
        <a href="#reserve">{fr ? "Réserver" : "Book a stay"} ↘</a>
      </div>
      <div
        className="cover"
        style={{
          backgroundImage:
            "linear-gradient(0deg,#06191fd9, #06191f52 74%),url('/" +
            photo +
            ".jpg')",
        }}
      >
        <div aria-live="polite">
          <small>{place.toUpperCase()}</small>
          <h1>{title}</h1>
        </div>
        <div className="coverActions">
          <a href={href}>{cta} ↗</a>
          <button
            onClick={() =>
              index
                ? location.assign(
                    "/?stay=" +
                      hotel.id +
                      "&tour=1&room=" +
                      (index === 1 ? "Sky" : "Suite"),
                  )
                : tour()
            }
          >
            {fr ? "Visite virtuelle" : "Take a 3D tour"} →
          </button>
        </div>
        <div className="slideControls">
          <button
            aria-label="Previous photograph"
            onClick={() => change((index + 2) % 3)}
          >
            ←
          </button>
          0{index + 1} / 03
          <button
            aria-label="Next photograph"
            onClick={() => change((index + 1) % 3)}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
