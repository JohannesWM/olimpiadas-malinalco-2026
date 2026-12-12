export type UserRole = "participant" | "admin";

export type MedalType = "gold" | "silver" | "bronze";

export type ScheduleStatus = "upcoming" | "live" | "completed" | "delayed";

export type ScheduleDay = "viernes-25" | "sabado-26";

export type DisciplineCategory = "individual" | "grupal";

export type DisciplineFormat =
  | "race"
  | "measurement"
  | "bracket"
  | "timed"
  | "judged"
  | "estimation"
  | "endurance";

export interface Delegation {
  id: string;
  name: string;
  shortName: string;
  color: string; // Hex color for paliacate & accents
  paliacateName: string;
  flagEmoji: string;
  captainName: string;
  capacity: number; // Flexible team size (e.g. 5, 6, 7)
  motto?: string;
}

export interface Participant {
  id: string;
  name: string;
  normalizedName: string;
  delegationId: string | null;
  ageGroup: "adulto" | "nino";
  isCaptain: boolean;
  disciplineIds: string[]; // Disciplines the participant signed up for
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
  scheduledTime: string; // e.g., "09:00"
  durationMinutes: number;
  teamSize: number | "all" | "open"; // 1 for ind, "open" for 3km, 2/3/4/"all" for grupal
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
  participantIds: string[]; // Who competed for prize money calculation
  participantNames: string[];
  scoreLabel?: string; // e.g. "12:45 min", "2.15 m", "9.3 pts"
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
  court?: string; // e.g. "Cancha 1" / "Cancha 2" for Pádel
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
  disciplineId: "clavados" | "batalla-de-baile";
  delegationId: string;
  judgeName: string; // Abuelo / Abuela name
  creatividad: number; // 1-10
  secondCriterion: number; // estilo (clavados) or coordinacion (baile) 1-10
  thirdCriterion: number; // ejecucion (clavados) or entretenimiento (baile) 1-10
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
  prizeMxn: number;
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
  prizeMxn: number;
}

export interface JudgeRankingRow {
  rank: number;
  isTied: boolean;
  delegation: Delegation;
  averageTotal: number;
  tiebreakerAvg: number; // creatividad for clavados, entretenimiento for batalla-de-baile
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
    totalPrizePoolMxn: number;
  };
}
