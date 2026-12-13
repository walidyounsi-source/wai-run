import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { parseXML, distance, valid, download, type Point } from "./sport";
import type { Props } from "./Modules";
export function Routes({ d, save }: Props) {
  const node = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [points, set] = useState<Point[]>([]),
    [recordedTrace, viewTrace] = useState<Point[][]>(),
    [online, enable] = useState(false),
    [name, title] = useState(""),
    [msg, notify] = useState(""),
    [km, target] = useState(5);
  useEffect(() => {
    if (!node.current) return;
    const m = L.map(node.current).setView([48.86, 2.35], 12);
    map.current = m;
    return () => {
      m.remove();
    };
  }, []);
  useEffect(() => {
    if (!online) return;
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      },
    ).addTo(map.current!);
    return () => {
      tiles.remove();
    };
  }, [online]);
  useEffect(() => {
    if (recordedTrace) return;
    const m = map.current!;
    const addPoint = (event: L.LeafletMouseEvent) =>
      set((current) => [...current, [event.latlng.lat, event.latlng.lng]]);
    m.on("click", addPoint);
    return () => {
      m.off("click", addPoint);
    };
  }, [recordedTrace]);
  useEffect(() => {
    const segments = recordedTrace ?? [points];
    const line = L.polyline(
      segments.map((segment) =>
        segment.map(([a, b]) => [a, b] as L.LatLngTuple),
      ),
      { color: "#487900", weight: 5 },
    ).addTo(map.current!);
    if (line.getBounds().isValid())
      map.current!.fitBounds(line.getBounds(), {
        padding: [16, 16],
        maxZoom: 16,
      });
    return () => {
      line.remove();
    };
  }, [points, recordedTrace]);
  async function api(action: string, body: object) {
    notify("");
    try {
      const res = await fetch("/api/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw Error();
      const coordinates = (await res.json()).features[0].geometry.coordinates;
      const list: number[][] =
        action === "search" ? [coordinates] : coordinates;
      set(valid(list.map(([b, a, z]) => [a, b, z])));
    } catch {
      notify(
        "Service indisponible. Vérifiez la clé OpenRouteService côté Netlify, les quotas ou le point de départ.",
      );
    }
  }
  const saved = [
    ...d.routes,
    ...d.runs
      .filter((r) => r.track?.length)
      .map((r) => ({
        name: r.day + " · " + r.km.toFixed(1) + " km",
        points: r.track!,
      })),
  ];
  const up = points.every((p) => Number.isFinite(p[2]))
    ? points
        .slice(1)
        .reduce((s, p, i) => s + Math.max(0, p[2]! - points[i][2]!), 0)
    : null;
  return (
    <>
      <section>
        <h3>Tracer un parcours</h3>
        <p>
          Touchez la carte pour ajouter des points. Les segments directs ne
          garantissent pas un chemin praticable.
        </p>
        <label>
          <input
            type="checkbox"
            checked={online}
            onChange={(e) => enable(e.target.checked)}
          />{" "}
          Autoriser le fond OpenStreetMap et les requêtes de routage
          OpenRouteService (zones, adresse ou points transmis).
        </label>
        <div ref={node} className="map" />
        {recordedTrace ? (
          <>
            <p>
              Trace du run ·{" "}
              {recordedTrace
                .reduce((km, segment) => km + distance(segment), 0)
                .toFixed(2)}{" "}
              km estimés
            </p>
            <button className="secondary" onClick={() => viewTrace(undefined)}>
              Revenir au tracé manuel
            </button>
          </>
        ) : (
          <>
            <p>
              {points.length} points · {distance(points).toFixed(2)} km estimés
              · D+{" "}
              {up == null || !points.length
                ? "indisponible"
                : Math.round(up) + " m estimés"}
            </p>
            <div className="row">
              <button
                onClick={() =>
                  navigator.geolocation?.getCurrentPosition(
                    (p) => set([[p.coords.latitude, p.coords.longitude]]),
                    () => notify("Localisation refusée"),
                  )
                }
              >
                Ma position
              </button>
              <button onClick={() => set((p) => p.slice(0, -1))}>
                Annuler
              </button>
              <button onClick={() => set([])}>Effacer</button>
            </div>
            {online && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    api("search", {
                      text: new FormData(e.currentTarget).get("address"),
                    });
                  }}
                >
                  <input required name="address" placeholder="Adresse" />
                  <button>Rechercher et remplacer le départ</button>
                </form>
                <label>
                  Distance de boucle (km)
                  <input
                    type="number"
                    value={km}
                    min="1"
                    max="50"
                    onChange={(e) => target(+e.target.value)}
                  />
                </label>
                <button
                  disabled={!points.length || km < 1 || km > 50}
                  onClick={() =>
                    api("route", {
                      coordinates: [[points[0][1], points[0][0]]],
                      options: {
                        round_trip: {
                          length: km * 1000,
                          points: 4,
                          seed: Math.floor(Math.random() * 100),
                        },
                      },
                    })
                  }
                >
                  Calculer une boucle piétonne
                </button>
                <button
                  disabled={points.length < 2 || points.length > 30}
                  onClick={() =>
                    api("route", {
                      coordinates: points.map(([a, b]) => [b, a]),
                    })
                  }
                >
                  Relier par des chemins (2 à 30 points)
                </button>
              </>
            )}
          </>
        )}
        <p role="status">{msg}</p>
      </section>
      <section>
        <h3>Mes parcours</h3>
        {d.runs
          .filter((run) => run.trackSegments?.length)
          .map((run, index) => (
            <button
              className="line"
              key={run.start ?? index}
              onClick={() => viewTrace(run.trackSegments)}
            >
              Voir le run du {run.day} · {run.km.toFixed(2)} km
            </button>
          ))}
        <label>
          Importer GPX
          <input
            type="file"
            accept=".gpx"
            onChange={async (e) => {
              try {
                const file = e.target.files![0];
                if (file.size > 16000000) throw Error();
                const p = parseXML(await file.text()).track;
                if (p.length < 2) throw Error();
                viewTrace(undefined);
                set(p);
                title(file.name);
              } catch {
                notify("Trace GPX invalide");
              }
            }}
          />
        </label>
        <input
          placeholder="Nom du parcours"
          value={name}
          onChange={(e) => title(e.target.value)}
        />
        <button
          className="primary"
          disabled={!!recordedTrace || !name.trim() || points.length < 2}
          onClick={() => save({ routes: [...d.routes, { name, points }] })}
        >
          Enregistrer le tracé
        </button>
        <button
          disabled={!!recordedTrace || points.length < 2}
          onClick={() =>
            download(
              "wai.gpx",
              '<?xml version="1.0"?><gpx version="1.1" creator="WAi RUN" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>' +
                points
                  .map(
                    ([a, b, z]) =>
                      '<trkpt lat="' +
                      a +
                      '" lon="' +
                      b +
                      '">' +
                      (Number.isFinite(z) ? "<ele>" + z + "</ele>" : "") +
                      "</trkpt>",
                  )
                  .join("") +
                "</trkseg></trk></gpx>",
            )
          }
        >
          Exporter GPX
        </button>
        {saved.map((r, i) => (
          <div className="line" key={i}>
            <button
              onClick={() => {
                viewTrace(undefined);
                set(r.points);
                title(r.name);
              }}
            >
              {r.name} · {distance(r.points).toFixed(1)} km
            </button>
            {i < d.routes.length && (
              <button
                onClick={() =>
                  save({ routes: d.routes.filter((x) => x !== r) })
                }
              >
                Retirer
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
