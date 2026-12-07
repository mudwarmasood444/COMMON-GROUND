/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * Globe locations. HONESTY RULE: only Nellore (and the signed-in user's own saved location) are real CommonGround places.
 * Every other city is an ILLUSTRATIVE node that exists only to show how connections look. No counts or activity are attached.
 */
export type GlobeKind = "home" | "you" | "illustrative";
export interface GlobeLocation { id: string; label: string; lat: number; lng: number; kind: GlobeKind; detail: string }

export const NELLORE: GlobeLocation = {
  id: "nellore", label: "Nellore", lat: 14.4426, lng: 79.9865, kind: "home",
  detail: "Nellore, Andhra Pradesh — CommonGround’s home community. Real requests, matches and impact appear on your Dashboard, Explore and Impact pages.",
};

const ILLUSTRATIVE_NOTE = "Illustrative network — not real member activity. Shown only to demonstrate how connections between communities could look.";
const city = (id: string, label: string, lat: number, lng: number): GlobeLocation => ({ id, label, lat, lng, kind: "illustrative", detail: `${label}. ${ILLUSTRATIVE_NOTE}` });

export const ILLUSTRATIVE: GlobeLocation[] = [
  city("hyderabad", "Hyderabad", 17.385, 78.4867), city("chennai", "Chennai", 13.0827, 80.2707), city("bengaluru", "Bengaluru", 12.9716, 77.5946),
  city("mumbai", "Mumbai", 19.076, 72.8777), city("delhi", "Delhi", 28.6139, 77.209), city("dubai", "Dubai", 25.2048, 55.2708),
  city("singapore", "Singapore", 1.3521, 103.8198), city("london", "London", 51.5074, -0.1278),
];

/** Great-circle distance in km (used to decide whether a saved location is distinct from Nellore). */
export function distKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function buildLocations(saved: { lat?: number | null; lng?: number | null; area?: string } | null | undefined): GlobeLocation[] {
  const out = [NELLORE, ...ILLUSTRATIVE];
  if (saved && typeof saved.lat === "number" && typeof saved.lng === "number" && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)
      && distKm(saved.lat, saved.lng, NELLORE.lat, NELLORE.lng) > 5) {
    out.push({ id: "you", label: saved.area || "Your saved location", lat: saved.lat, lng: saved.lng, kind: "you", detail: "Your saved location from your profile (visible only to you here)." });
  }
  return out;
}

/** lat/lng (degrees) → point on a sphere, matching three.js SphereGeometry's equirectangular UV layout. */
export function latLngToXYZ(lat: number, lng: number, r = 1): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180, theta = ((lng + 180) * Math.PI) / 180;
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)];
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}
