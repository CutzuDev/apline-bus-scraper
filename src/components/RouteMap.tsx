import { useEffect, useState } from "react";
import { latLng } from "leaflet";
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface StopPoint {
  name: string;
  lat: number;
  lng: number;
}

interface MapRouteData {
  polyline: [number, number][];
  stops: StopPoint[];
  relationId: number;
}

interface RouteMapProps {
  routeNumber: string;
  direction: string;
  stationName: string;
  directionFrom?: string;
  directionTo?: string;
}

const departureColor = "#15803d";
const arrivalColor = "#dc2626";

function stopWords(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/ă/g, "a").replace(/â/g, "a")
    .replace(/î/g, "i")
    .replace(/ș/g, "s").replace(/ş/g, "s")
    .replace(/ț/g, "t").replace(/ţ/g, "t")
    .replace(/[^a-z0-9 ]/g, "")
    .split(/\s+/)
    .filter(w => w.length >= 3);
}

function matchesStop(osmName: string, ratbvName: string): boolean {
  const osmWords = new Set(stopWords(osmName));
  return stopWords(ratbvName).some(w => osmWords.has(w));
}

function isSameStop(a: StopPoint, b: StopPoint): boolean {
  if (a.lat === b.lat && a.lng === b.lng) return true;

  // OSM can list a nearby stop position and platform for the same station.
  return a.name !== "" && a.name === b.name && latLng(a.lat, a.lng).distanceTo([b.lat, b.lng]) < 30;
}

function FitBounds({ coords }: { coords: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (coords.length > 0) {
      map.fitBounds(coords, { padding: [20, 20] });
    }
  }, [map, coords]);
  return null;
}

export function RouteMap({ routeNumber, direction, stationName, directionFrom, directionTo }: RouteMapProps) {
  const [data, setData] = useState<MapRouteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ line: routeNumber, direction });
    if (directionFrom) params.set("from", directionFrom);
    if (directionTo) params.set("to", directionTo);

    fetch(`/api/map-route?${params}`)
      .then((res) => {
        if (!res.ok) return res.json().then((e) => { throw new Error(e.error ?? "Eroare"); });
        return res.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [routeNumber, direction, directionFrom, directionTo]);

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground text-sm animate-pulse">
        Se incarca harta...
      </div>
    );
  }

  if (error || !data || data.polyline.length === 0) {
    return (
      <div className="h-20 flex items-center justify-center text-muted-foreground text-xs">
        Harta indisponibila
      </div>
    );
  }

  const trackedStop = data.stops.find((s) => matchesStop(s.name, stationName));
  // Stops are in OSM relation order for the selected direction.
  const termini = data.stops.length > 1 ? [
    { stop: data.stops[0], label: "Plecare", color: departureColor, name: directionFrom },
    { stop: data.stops[data.stops.length - 1], label: "Sosire", color: arrivalColor, name: directionTo },
  ] : [];
  const [departure, arrival] = termini;
  const sharedTerminus = departure && arrival && isSameStop(departure.stop, arrival.stop);
  const isTracked = (stop: StopPoint) => trackedStop !== undefined && isSameStop(stop, trackedStop);
  const isTerminus = (stop: StopPoint) => termini.some((terminus) => isSameStop(stop, terminus.stop));

  return (
    <div className="isolate overflow-hidden rounded-xl" style={{ height: 280 }}>
      <MapContainer
        center={data.polyline[Math.floor(data.polyline.length / 2)]}
        zoom={14}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitBounds coords={data.polyline} />

        {/* The dark edge keeps the pale line visible against light map tiles. */}
        <Polyline
          positions={data.polyline}
          interactive={false}
          pathOptions={{ color: "#315b84", weight: 7, opacity: 0.95 }}
        />
        <Polyline
          positions={data.polyline}
          interactive={false}
          pathOptions={{ color: "#e1f2ff", weight: 3.5, opacity: 1 }}
        />

        {data.stops.map((stop, i) => isTracked(stop) || isTerminus(stop) ? null : (
          <CircleMarker
            key={i}
            center={[stop.lat, stop.lng]}
            radius={4}
            pathOptions={{
              color: "var(--primary)",
              fillColor: "var(--primary-foreground)",
              fillOpacity: 1,
              weight: 2,
            }}
          >
            {stop.name && <Tooltip direction="top" offset={[0, -4]}>{stop.name}</Tooltip>}
          </CircleMarker>
        ))}

        {/* Tracked station highlight */}
        {trackedStop && !isTerminus(trackedStop) && (
          <CircleMarker
            center={[trackedStop.lat, trackedStop.lng]}
            radius={8}
            pathOptions={{
              color: "var(--primary-foreground)",
              fillColor: "var(--sidebar-primary)",
              fillOpacity: 1,
              weight: 2,
            }}
          >
            <Tooltip direction="top" offset={[0, -8]} permanent>
              {trackedStop.name || stationName}
            </Tooltip>
          </CircleMarker>
        )}

        {sharedTerminus ? (
          <CircleMarker
            center={[departure.stop.lat, departure.stop.lng]}
            radius={isTracked(departure.stop) ? 9 : 7}
            pathOptions={{ color: arrivalColor, fillColor: departureColor, fillOpacity: 1, weight: 3 }}
          >
            <Tooltip direction="top" offset={[0, -9]} permanent={isTracked(departure.stop)}>
              Plecare și sosire{departure.stop.name && ` · ${departure.stop.name}`}
            </Tooltip>
          </CircleMarker>
        ) : termini.map(({ stop, label, color, name }) => (
          <CircleMarker
            key={label}
            center={[stop.lat, stop.lng]}
            radius={isTracked(stop) ? 9 : 7}
            pathOptions={{ color: "#fff", fillColor: color, fillOpacity: 1, weight: 2 }}
          >
            <Tooltip direction="top" offset={[0, -9]} permanent={isTracked(stop)}>
              {label}{(stop.name || name) && ` · ${stop.name || name}`}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
