/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
export type Verification = "unverified" | "email" | "id_verified";
export type Role = "user" | "moderator" | "admin";

export interface Review { id: string; author: string; rating: number; text: string; date: string }
export interface Badge { id: string; label: string; icon: string }

export interface User {
  id: string;
  name: string;
  displayName: string;
  email: string;
  avatar: string;
  bio: string;
  skills: string[];
  interests: string[];
  languages: string[];
  area: string;
  lat?: number | null;
  lng?: number | null;
  serviceRadius: number;
  availability: { days: string[]; slots: string[]; remote: boolean };
  rating: number;
  credits: number;
  trustScore: number;
  completedTasks: number;
  hoursContributed: number;
  communityImpactScore: number;
  joinedDate: string;
  verificationStatus: Verification;
  /** Server-assigned. Used only to show/hide navigation; every admin API enforces the role again on the server. */
  role: Role;
  badges: Badge[];
  achievements: string[];
  reviews: Review[];
}

export interface HelpRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  requiredSkill: string;
  estimatedHours: number;
  lat: number;
  lng: number;
  radiusKm: number;
  preferredTime: string;
  privacy: "public" | "verified" | "private";
  distanceKm?: number;
  author?: string;
}

export interface HelperMatch {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  trustScore: number;
  matchPercent: number;
  distanceKm: number;
  skills: string[];
  availability: string;
  reasons: string[];
}

export interface Transaction {
  id: string;
  label: string;
  amount: number;
  date: string;
  type: "earned" | "spent";
}

/** Shapes returned by the FastAPI backend (snake_case, as sent over the wire). */
export type RequestStatus = "open" | "accepted" | "in_progress" | "completed" | "removed";

export interface ApiRequest {
  id: number;
  author_id: number;
  helper_id: number | null;
  author_name: string | null;
  title: string;
  description: string;
  category: string;
  required_skill: string;
  estimated_hours: number;
  latitude: number;
  longitude: number;
  radius_km: number;
  preferred_time: string;
  privacy: "public" | "verified" | "private";
  status: RequestStatus;
  created_at: string;
  distance_km: number | null;
}

export interface ApiMatch {
  id: number; name: string; rating: number; trust_score: number; match_percent: number;
  distance_km: number; skills: string[]; availability: string; reasons: string[];
}

export interface ApiTransaction { id: number; label: string; amount: number; created_at: string }
export interface ApiWallet { balance: number; earned: number; spent: number }
export interface ApiMessage { id: number; sender_id: number; sender_name: string; body: string; created_at: string }
