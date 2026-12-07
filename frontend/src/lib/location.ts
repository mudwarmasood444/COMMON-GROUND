/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import type { User } from "@/types";

/** Default location, used ONLY when the user has not saved one. Never overwrites a saved location. */
export const DEFAULT_LOCATION = { label: "Nellore, Andhra Pradesh", lat: 14.4426, lng: 79.9865 } as const;

export interface Place { label: string; lat: number; lng: number; isDefault: boolean }

/** Saved profile location → otherwise Nellore. */
export function placeFor(user: Pick<User, "area" | "lat" | "lng"> | null | undefined): Place {
  if (user && typeof user.lat === "number" && typeof user.lng === "number") {
    return { label: user.area || "Your saved location", lat: user.lat, lng: user.lng, isDefault: false };
  }
  return { ...DEFAULT_LOCATION, label: user?.area || DEFAULT_LOCATION.label, isDefault: true };
}
