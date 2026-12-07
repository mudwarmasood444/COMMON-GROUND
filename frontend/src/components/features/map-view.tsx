/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useMemo } from "react";
import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "@/lib/theme";
import type { ApiRequest } from "@/types";

/** Leaflet draws with concrete colours, so read the active theme's tokens (re-read when the theme changes). */
function useMapColors() {
  const { theme } = useTheme();
  return useMemo(() => {
    const cs = getComputedStyle(document.documentElement);
    const c = (n: string, fb: string) => { const v = cs.getPropertyValue(n).trim().split(/\s+/).join(","); return v ? `rgb(${v})` : fb; };
    return { you: c("--c-primary", "#4169FF"), band: c("--c-secondary", "#48D9F5"), request: c("--c-accent", "#22C55E"), ring: theme === "dark" ? "#fff" : "#0F172A" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
}

/** Leaflet map: dark tile filter in dark theme, plain tiles in light (globals.css), distance bands, request markers. */
export default function MapView({ requests, radiusKm, center, onSelect }: { requests: ApiRequest[]; radiusKm: number; center: [number, number]; onSelect?: (id: number) => void }) {
  const col = useMapColors();
  return (
    <MapContainer key={`${center[0]},${center[1]}`} center={center} zoom={13} scrollWheelZoom className="h-full w-full" attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {[0.33, 0.66, 1].map((f) => (
        <Circle key={f} center={center} radius={radiusKm * 1000 * f} pathOptions={{ color: col.band, weight: 1, fillColor: col.band, fillOpacity: 0.04 / f, dashArray: "4 6" }} />
      ))}
      <CircleMarker center={center} radius={9} pathOptions={{ color: col.ring, weight: 3, fillColor: col.you, fillOpacity: 1 }}>
        <Popup>You are here</Popup>
      </CircleMarker>
      {requests.map((r) => (
        <CircleMarker key={r.id} center={[r.latitude, r.longitude]} radius={10} pathOptions={{ color: col.request, weight: 2, fillColor: col.request, fillOpacity: 0.7 }} eventHandlers={{ click: () => onSelect?.(r.id) }}>
          <Popup><b>{r.title}</b><br />{r.category} · {r.distance_km} km</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
