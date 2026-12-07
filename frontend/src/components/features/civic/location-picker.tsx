/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { Circle, CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function Clicks({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e: { latlng: { lat: number; lng: number } }) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Tap/click the map to drop a pin (manual location). The shaded circle is the Nellore service area. */
export default function LocationPicker({ value, area, onPick }: {
  value: { lat: number; lng: number } | null; area: { lat: number; lng: number; radius_km: number }; onPick: (lat: number, lng: number) => void;
}) {
  const c: [number, number] = value ? [value.lat, value.lng] : [area.lat, area.lng];
  return (
    <MapContainer key={value ? "pin" : "none"} center={c} zoom={value ? 16 : 12} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Circle center={[area.lat, area.lng]} radius={area.radius_km * 1000} pathOptions={{ color: "#3454E0", weight: 1, fillOpacity: 0.03, dashArray: "4 6" }} />
      <Clicks onPick={onPick} />
      {value && <CircleMarker center={[value.lat, value.lng]} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#3454E0", fillOpacity: 1 }} />}
    </MapContainer>
  );
}
