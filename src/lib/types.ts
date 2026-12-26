export type UserRole = "participant" | "admin";

export type MedalType = "gold" | "silver" | "bronze";

export type ScheduleStatus = "upcoming" | "live" | "completed" | "delayed";

export type ScheduleDay = "sabado-26";

export type DisciplineCategory =
  | "individual"
  | "equipo"
  | "parejas-relevos"
  | "abierta";

export type DisciplineFormat =
  | "race"
  | "measurement"
  | "bracket"
  | "timed"
  | "judged"
  | "estimation"
  | "accuracy";

export interface Delegation {
  id: string;
  name: string;
  shortName: string;
  color: string; // Hex color for team badge & accents
  paliacateName: string;
  flagEmoji: string;
  captainName: string;
  capacity: number;
  motto?: string;
}

export interface FootballAlliance {
  id: string; // e.g. "futbol-azul"
  name: string; // e.g. "AZUL"
  shortName: string; // e.g. "AZUL"
  color: string;
  teamIds: [string, string];
  label: string; // e.g. "Team 1 + Team 6"
}

export interface Participant {
  id: string;
  name: string;
  normalizedName: string;
  delegationId: string | null;
  ageGroup: "adulto" | "nino";
  isCaptain: boolean;
  disciplineIds: string[];
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  normalizedName: string;
  passwordHash: string; // scrypt salt:hash
  createdAt: string;
}

export interface Discipline {
  id: string;
  number: number; // 1..16
  name: string;
  category: DisciplineCategory;
  block: string;
  scheduledTime: string; // e.g., "10:00–10:20"
  durationMinutes: number;
  teamSize: number | "all" | "open" | "combined";
  teamSizeLabel: string;
  format: DisciplineFormat;
  rulesSummary: string;
  tiebreaker: string;
  notes?: string;
  hasBracket: boolean;
  isJudged: boolean;
}

export interface ScheduleItem {
  id: string;
  day: ScheduleDay;
  dayLabel: string;
  block: string;
  time: string;
  title: string;
  subtitle?: string;
  disciplineId?: string;
  status: ScheduleStatus;
  location?: string;
  liveNote?: string;
}

export interface MedalAward {
  id: string;
  disciplineId: string;
  delegationId: string;
  medal: MedalType;
  participantIds: string[];
  participantNames: string[];
  scoreLabel?: string;
  awardedAt: string;
  awardedBy: string;
}

export interface BracketMatch {
  id: string;
  round: "prelim" | "quarter" | "semi" | "bronze" | "final";
  matchNumber: number;
  delegationAId: string | null;
  delegationBId: string | null;
  scoreA: string;
  scoreB: string;
  winnerId: string | null;
  court?: string;
  scheduledTime?: string;
  nextMatchId?: string;
  nextSlot?: "A" | "B";
  loserNextMatchId?: string;
  loserNextSlot?: "A" | "B";
}

export interface DisciplineBracket {
  disciplineId: string;
  updatedAt: string;
  matches: BracketMatch[];
}

export interface JudgeScore {
  id: string;
  disciplineId: "dance-battle";
  delegationId: string;
  judgeName: string; // e.g. "Juez IA"
  ritmo: number; // 1-10
  creatividad: number; // 1-10
  tecnica: number; // 1-10
  espectaculo: number; // 1-10
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: "info" | "highlight" | "urgent";
  createdAt: string;
  author: string;
}

export interface OlympicsDatabase {
  version: number;
  updatedAt: string;
  liveHeadline: string;
  delegations: Delegation[];
  participants: Participant[];
  admins: AdminUser[];
  disciplines: Discipline[];
  schedule: ScheduleItem[];
  medalAwards: MedalAward[];
  brackets: DisciplineBracket[];
  judgeScores: JudgeScore[];
  announcements: Announcement[];
}

export interface DelegationStanding {
  rank: number;
  isTied: boolean;
  delegation: Delegation;
  gold: number;
  silver: number;
  bronze: number;
  totalMedals: number;
  points: number; // Oro 100 pts, Plata 50 pts, Bronce 20 pts
  memberCount: number;
  awards: MedalAward[];
}

export interface ParticipantStanding {
  participantId: string;
  name: string;
  delegationId: string | null;
  delegationName: string;
  delegationColor: string;
  gold: number;
  silver: number;
  bronze: number;
  totalMedals: number;
  points: number;
}

export interface JudgeRankingRow {
  rank: number;
  isTied: boolean;
  delegation: Delegation;
  averageTotal: number;
  tiebreakerAvg: number; // espectaculo avg
  judgeCount: number;
  scores: JudgeScore[];
}

export interface SessionPayload {
  userId: string;
  name: string;
  role: UserRole;
  exp: number;
}

export interface PublicOlympicsState {
  updatedAt: string;
  liveHeadline: string;
  delegations: Delegation[];
  participants: Participant[];
  disciplines: Discipline[];
  schedule: ScheduleItem[];
  medalAwards: MedalAward[];
  brackets: DisciplineBracket[];
  judgeScores: JudgeScore[];
  announcements: Announcement[];
  standings: DelegationStanding[];
  participantStandings: ParticipantStanding[];
  summary: {
    totalParticipants: number;
    adultCount: number;
    childCount: number;
    totalDelegations: number;
    totalDisciplines: number;
    completedDisciplines: number;
    totalMedalsAwarded: number;
    totalPointsAwarded: number;
  };
}

export interface SnapshotSummary {
  id: string;
  createdAt: string;
  label: string;
  source: "neon" | "blob" | "local";
  medals: number;
  brackets: number;
  judgeScores: number;
  participants: number;
}

export interface StorageDiagnostics {
  mode: "neon+blob" | "neon" | "blob" | "supabase" | "local-file" | "ephemeral-tmp";
  isDurable: boolean;
  primary: string;
  mirror: string | null;
  lastSavedAt: string;
  snapshotCount: number;
  lastMirrorError?: string | null;
}
