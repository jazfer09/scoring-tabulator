export type Role = "admin" | "judge";

export type Level = "elementary" | "junior_high" | "senior_high" | "college";

export const LEVEL_LABELS: Record<Level, string> = {
  elementary: "Elementary",
  junior_high: "Junior High School",
  senior_high: "Senior High School",
  college: "College",
};

export const LEVEL_OPTIONS: Level[] = ["elementary", "junior_high", "senior_high", "college"];

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: Role;
}

export interface ManagedUser {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface EventItem {
  id: string;
  name: string;
  description?: string;
  level: Level;
  date: string;
  schedule: string;
  createdAt: string;
}

export interface Criterion {
  id: string;
  eventId: string;
  name: string;
  weight: number;
}

export interface Contestant {
  id: string;
  eventId: string;
  name: string;
  number?: string;
}

export interface JudgeInfo {
  id: string;
  eventId: string;
  name: string;
  username: string;
}

export interface AvailableJudge {
  id: string;
  username: string;
  fullName: string;
  assigned: boolean;
}

export interface CriterionBreakdown {
  criterionId: string;
  criterionName: string;
  weight: number;
  rawScore: number | null;
  weightedScore: number | null;
}

export interface JudgeResult {
  judgeId: string;
  judgeName: string;
  criteriaBreakdown: CriterionBreakdown[];
  complete: boolean;
  judgeTotal: number | null;
}

export interface ContestantResult {
  contestantId: string;
  contestantName: string;
  contestantNumber: string;
  perJudge: JudgeResult[];
  finalScore: number | null;
  fullyJudged: boolean;
  rank: number | null;
}

export interface ResultsResponse {
  event: EventItem;
  criteria: Criterion[];
  judges: { id: string; name: string }[];
  contestants: Contestant[];
  totalWeight: number;
  weightWarning: boolean;
  results: ContestantResult[];
}
