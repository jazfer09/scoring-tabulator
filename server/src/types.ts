export type Role = "admin" | "judge";

export type Level = "elementary" | "junior_high" | "senior_high" | "college";

export const LEVEL_LABELS: Record<Level, string> = {
  elementary: "Elementary",
  junior_high: "Junior High School",
  senior_high: "Senior High School",
  college: "College",
};

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface EventItem {
  id: string;
  name: string;
  description?: string;
  level: Level;
  date: string; // ISO date, e.g. 2026-09-15
  schedule: string; // free text, e.g. "9:00 AM - 12:00 NN, Auditorium"
  createdAt: string;
}

export interface Criterion {
  id: string;
  eventId: string;
  name: string;
  weight: number; // percentage, all criteria for one event should sum to 100
}

export interface Contestant {
  id: string;
  eventId: string;
  name: string;
  number?: string; // e.g. contestant number / section / team name
}

// Assignment of a judge (User with role "judge") to an event. An event can
// have multiple judges assigned to it, and a judge can be assigned to
// multiple events.
export interface EventJudge {
  id: string;
  eventId: string;
  userId: string;
}

export interface ScoreEntry {
  id: string;
  eventId: string;
  judgeId: string; // User.id of the judge who scored
  contestantId: string;
  criterionId: string;
  score: number; // raw score given by judge, 0-100
  updatedAt: string;
}

export interface DBShape {
  users: User[];
  events: EventItem[];
  criteria: Criterion[];
  contestants: Contestant[];
  eventJudges: EventJudge[];
  scores: ScoreEntry[];
}

// Convenience shape used by routes that need "judge" display info
// (id + display name) without leaking password hashes to the client.
export interface JudgeInfo {
  id: string;
  eventId: string;
  name: string;
  username: string;
}
