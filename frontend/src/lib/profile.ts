/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import type { User } from "@/types";
import { DEFAULT_LOCATION } from "@/lib/location";

/** Shape returned by GET /auth/me (backend UserOut). */
export interface MeOut {
  id: number; name: string; email: string; avatar: string; bio: string;
  skills: string[]; interests: string[]; languages: string[]; area: string;
  latitude?: number | null; longitude?: number | null; service_radius: number;
  availability: { days?: string[]; slots?: string[]; remote?: boolean };
  rating: number; credits: number; trust_score: number; completed_tasks: number; hours_contributed: number;
  impact_score: number; verification_status: User["verificationStatus"]; role?: User["role"]; joined_at: string;
  badges?: unknown[]; achievements?: unknown[];
}

const asLabel = (b: unknown): string | null =>
  typeof b === "string" ? b : b && typeof b === "object" && "label" in b ? String((b as { label: unknown }).label) : null;

/** Maps the real backend account into the UI user model so the app shows the logged-in user's own data. */
export function mapMe(m: MeOut): User {
  return {
    id: String(m.id), name: m.name, displayName: m.name.split(" ")[0], email: m.email, avatar: m.avatar,
    bio: m.bio, skills: m.skills, interests: m.interests, languages: m.languages,
    // The default is for display only when nothing is saved; it is never written back to the account.
    area: m.area || DEFAULT_LOCATION.label, lat: m.latitude ?? null, lng: m.longitude ?? null,
    serviceRadius: m.service_radius,
    availability: { days: m.availability?.days ?? [], slots: m.availability?.slots ?? [], remote: !!m.availability?.remote },
    rating: m.rating, credits: m.credits, trustScore: m.trust_score, completedTasks: m.completed_tasks,
    hoursContributed: m.hours_contributed, communityImpactScore: m.impact_score, joinedDate: m.joined_at,
    verificationStatus: m.verification_status, role: m.role ?? "user",
    badges: (m.badges ?? []).map(asLabel).filter((x): x is string => !!x).map((label, i) => ({ id: `b${i}`, label, icon: "🏅" })),
    achievements: (m.achievements ?? []).map(asLabel).filter((x): x is string => !!x),
    reviews: [],
  };
}
