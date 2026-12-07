/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { STATUS_COLOR, type ComplaintBrief } from "@/lib/civic";

/** Public issue map. Coordinates arrive already rounded (~110 m) from the server for other residents' complaints. */
export default function CivicMap({ items, center, selectedId, onSelect }: {
  items: ComplaintBrief[]; center: [number, number]; selectedId?: number | null; onSelect?: (id: number) => void;
}) {
  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {items.filter((c) => c.latitude != null && c.longitude != null).map((c) => (
        <CircleMarker
          key={c.id} center={[c.latitude as number, c.longitude as number]} radius={c.id === selectedId ? 12 : 9}
          pathOptions={{ color: "#ffffff", weight: c.id === selectedId ? 3 : 2, fillColor: STATUS_COLOR[c.status], fillOpacity: 0.95 }}
          eventHandlers={{ click: () => onSelect?.(c.id) }}
        >
          <Popup>
            <b>{c.title}</b><br />{c.category_label} · {c.status_label}<br />
            <Link href={`/civic/complaints/${c.id}`}>View details</Link>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
