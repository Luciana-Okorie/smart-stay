import { Map, Sparkles, ArrowUpRight } from "lucide-react";
import "./discovery.css";

export function Discovery({
  fr,
  map,
  plan,
  tour,
}: {
  fr: boolean;
  map: () => void;
  plan: () => void;
  tour: () => void;
}) {
  return (
    <div className="discovery">
      <small>
        SMART STAY &nbsp; / &nbsp; {fr ? "CARNET DE VOYAGE" : "TRAVEL COLLECTION"}
      </small>
      <h1>
        {fr ? "Où partons-nous" : "Where to"}{" "}
        <em>{fr ? "demain ?" : "next?"}</em>
      </h1>
      <p>
        {fr
          ? "Explorez les hôtels, visitez les chambres et préparez votre voyage."
          : "Find a stay, step inside the room and plan your days."}
      </p>
      <div>
        <button onClick={plan}>
          <Sparkles />
          {fr ? "Planifier mon voyage" : "Plan my trip"}
        </button>
        <button onClick={map}>
          <Map />
          {fr ? "Carte" : "Explore map"}
        </button>
        <button onClick={tour}>
          {fr ? "Visite 3D" : "Tour a room in 3D"} <ArrowUpRight />
        </button>
      </div>
    </div>
  );
}
