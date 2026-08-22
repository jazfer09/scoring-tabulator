import type {
  EventItem,
  Criterion,
  Contestant,
  JudgeInfo,
  AvailableJudge,
  ResultsResponse,
  AuthUser,
  ManagedUser,
  Role,
  Level,
} from "./types";

const BASE = "/api";
const TOKEN_KEY = "tabulator_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Thrown when the server says our session is invalid/expired, so callers
// (AuthContext) can react by logging the user out.
export class AuthError extends Error {}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });
  if (res.status === 401) {
    let message = "Session expired. Mag-login ulit.";
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new AuthError(message);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    request<{ token: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  me: () => request<AuthUser>("/auth/me"),

  // Users (admin only)
  listUsers: () => request<ManagedUser[]>("/users"),
  createUser: (username: string, password: string, fullName: string, role: Role) =>
    request<ManagedUser>("/users", {
      method: "POST",
      body: JSON.stringify({ username, password, fullName, role }),
    }),
  updateUser: (id: string, data: { fullName?: string; role?: Role; password?: string }) =>
    request<ManagedUser>(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteUser: (id: string) => request<void>(`/users/${id}`, { method: "DELETE" }),

  // Events
  listEvents: (level?: Level) =>
    request<EventItem[]>(`/events${level ? `?level=${level}` : ""}`),
  createEvent: (data: { name: string; description?: string; level: Level; date: string; schedule: string }) =>
    request<EventItem>("/events", { method: "POST", body: JSON.stringify(data) }),
  updateEvent: (
    id: string,
    data: Partial<Pick<EventItem, "name" | "description" | "level" | "date" | "schedule">>
  ) => request<EventItem>(`/events/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: "DELETE" }),

  // Criteria
  listCriteria: (eventId: string) => request<Criterion[]>(`/events/${eventId}/criteria`),
  createCriterion: (eventId: string, name: string, weight: number) =>
    request<Criterion>(`/events/${eventId}/criteria`, {
      method: "POST",
      body: JSON.stringify({ name, weight }),
    }),
  updateCriterion: (id: string, data: Partial<Pick<Criterion, "name" | "weight">>) =>
    request<Criterion>(`/events/criteria/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCriterion: (id: string) => request<void>(`/events/criteria/${id}`, { method: "DELETE" }),

  // Contestants
  listContestants: (eventId: string) => request<Contestant[]>(`/events/${eventId}/contestants`),
  createContestant: (eventId: string, name: string, number?: string) =>
    request<Contestant>(`/events/${eventId}/contestants`, {
      method: "POST",
      body: JSON.stringify({ name, number }),
    }),
  updateContestant: (id: string, data: Partial<Pick<Contestant, "name" | "number">>) =>
    request<Contestant>(`/events/contestants/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteContestant: (id: string) => request<void>(`/events/contestants/${id}`, { method: "DELETE" }),

  // Judge assignment
  listAssignedJudges: (eventId: string) => request<JudgeInfo[]>(`/events/${eventId}/judges`),
  listAvailableJudges: (eventId: string) =>
    request<AvailableJudge[]>(`/events/${eventId}/available-judges`),
  assignJudge: (eventId: string, userId: string) =>
    request<{ id: string }>(`/events/${eventId}/judges`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  unassignJudge: (eventId: string, userId: string) =>
    request<void>(`/events/${eventId}/judges/${userId}`, { method: "DELETE" }),

  // Scores
  submitScores: (eventId: string, contestantId: string, entries: { criterionId: string; score: number }[]) =>
    request(`/events/${eventId}/scores`, {
      method: "POST",
      body: JSON.stringify({ contestantId, entries }),
    }),
  listScores: (eventId: string, judgeId?: string, contestantId?: string) => {
    const params = new URLSearchParams();
    if (judgeId) params.set("judgeId", judgeId);
    if (contestantId) params.set("contestantId", contestantId);
    const qs = params.toString();
    return request<{ criterionId: string; score: number }[]>(
      `/events/${eventId}/scores${qs ? `?${qs}` : ""}`
    );
  },

  // Results
  getResults: (eventId: string) => request<ResultsResponse>(`/events/${eventId}/results`),
};
