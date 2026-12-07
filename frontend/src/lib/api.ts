/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { useAuth } from "@/stores/auth-store";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/** Backend origin without the /api/v1 suffix. Uploaded photos are served from `${API_ORIGIN}/uploads/...`. */
export const API_ORIGIN = BASE.replace(/\/api\/v\d+\/?$/, "");

/** Turn a backend-relative asset path (e.g. "/uploads/listings/ab12.jpg") into an absolute URL usable in <img src>. */
export const assetUrl = (path: string | null | undefined): string => (!path ? "" : /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`);

/** Build a query string, skipping empty values: qs({ q: "x", page: undefined }) → "?q=x". */
export function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = "ApiError"; }
}

/** FastAPI returns `detail` as a string, or as a list of validation errors (422). */
function readDetail(body: unknown, fallback: string): string {
  const d = (body as { detail?: unknown } | null)?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    return d.map((x) => {
      const loc = Array.isArray(x?.loc) ? x.loc.filter((p: unknown) => p !== "body").join(".") : "";
      return `${loc ? loc + ": " : ""}${x?.msg ?? "invalid value"}`;
    }).join("; ");
  }
  return fallback;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuth.getState().token;
  let res: Response;
  // FormData bodies must NOT get a JSON Content-Type: the browser has to add the multipart boundary itself.
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("Can't reach the CommonGround server. Check that the backend is running and try again.", 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = readDetail(body, `Request failed (${res.status})`);
    // Expired/invalid session on a real account → sign out so the app never sits in a broken state.
    // (Login itself returns 401 for wrong credentials; that must not trigger logout.)
    if (res.status === 401 && token && token !== "demo-token" && !path.startsWith("/auth/login")) {
      useAuth.getState().logout();
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const post = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
export const put = <T>(path: string, body: unknown) => api<T>(path, { method: "PUT", body: JSON.stringify(body) });
export const patch = <T>(path: string, body: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(body) });
export const del = <T = void>(path: string) => api<T>(path, { method: "DELETE" });
/** Multipart upload, e.g. postForm("/lolex/listings/5/images", { file }). */
export const postForm = <T>(path: string, fields: Record<string, string | Blob>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return api<T>(path, { method: "POST", body: fd });
};

export const login = (email: string, password: string) =>
  post<{ access_token: string }>("/auth/login", { email, password });

export const register = (payload: Record<string, unknown>) =>
  post<{ access_token: string }>("/auth/register", payload);
