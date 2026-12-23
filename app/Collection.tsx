import { useEffect } from "react";

type Property = { name: string; id: number };
export function Collection({
  hotel,
  managed,
  hotels,
  services,
  money,
}: {
  hotel: Property;
  managed: number[];
  hotels: Property[];
  services: {
    hotel: number;
    title: string;
    id: number;
    description: string;
    price: number;
  }[];
  money: (n: number) => string;
}) {
  const base = "/hotels/" + hotel.id + "/";
  return (
    <>
      <div className="collectionNav">
        <a href={base}>Featured hotel · {hotel.name} ↗</a>
        {[
          "Dining",
          "Wellness",
          "Experiences",
          "Events",
          "Offers",
          "Gifts",
          "Concierge",
        ].map((x) => (
          <a
            key={x}
            href={
              base + "#" + (x === "Concierge" ? "requests" : x.toLowerCase())
            }
          >
            {x}
          </a>
        ))}
        {hotels
          .filter((x) => managed.includes(x.id))
          .map((x) => (
            <a key={x.id} href={"/desk/" + x.id + "/"}>
              Manage {x.name}
            </a>
          ))}
      </div>
      <div className="houseEdit" id="experiences">
        <div>
          <small>
            FEATURED HOTEL &nbsp; / &nbsp; {hotel.name.toUpperCase()}
          </small>
          <h2>Beyond the room</h2>
          <a href={base + "#requests"}>Ask the concierge ↗</a>
        </div>
        <div>
          {services
            .filter((x) => x.hotel === hotel.id)
            .slice(0, 4)
            .map((x) => (
              <details key={x.id}>
                <summary>
                  {x.title}
                  <span>{x.price ? money(x.price) : "Enquire"} ＋</span>
                </summary>
                <p>{x.description}</p>
                <a
                  href={
                    x.price
                      ? "/?stay=" + hotel.id + "&extra=" + x.id
                      : base + "#requests"
                  }
                >
                  {x.price ? "Add to a stay" : "Request a quote"} →
                </a>
              </details>
            ))}
        </div>
      </div>
    </>
  );
}

export function useTourLog(hotel: number | undefined, room: string) {
  useEffect(() => {
    if (!hotel) return;
    const start = Date.now();
    const log = (body: object) =>
      fetch("/api/tours/", {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": document.cookie.match(/csrftoken=([^;]+)/)?.[1] || "",
        },
        body: JSON.stringify({ hotel, room, ...body }),
      });
    const visit = log({})
      .then((r) => r.json())
      .catch(() => null);
    const finish = () => {
      const seconds = Math.round((Date.now() - start) / 1000);
      void visit
        .then((v) => v?.id && log({ id: v.id, seconds }))
        .catch(() => {});
    };
    window.addEventListener("pagehide", finish);
    return () => {
      window.removeEventListener("pagehide", finish);
      finish();
    };
  }, [hotel, room]);
}
