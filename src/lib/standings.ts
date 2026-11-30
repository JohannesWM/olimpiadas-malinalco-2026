import { PRIZE_MXN } from "./constants";
import type {
  BracketMatch,
  Delegation,
  DelegationStanding,
  Discipline,
  JudgeRankingRow,
  JudgeScore,
  MedalAward,
  Participant,
  ParticipantStanding,
} from "./types";

/**
 * Compute how many participants receive the medal prize for a given award.
 * PDF Rule:
 * - Solo quienes compiten reciben premio ($100 Oro, $50 Plata, $20 Bronce por participante).
 * - If specific participants are recorded on the award, use that exact count.
 * - Otherwise fall back to the discipline's standard team size (or delegation capacity for "all").
 */
export function getAwardRecipientCount(
  award: MedalAward,
  discipline: Discipline | undefined,
  delegation: Delegation | undefined
): number {
  if (award.participantIds.length > 0) {
    return award.participantIds.length;
  }
  if (award.participantNames.length > 0) {
    return award.participantNames.length;
  }
  if (!discipline) return 1;
  if (typeof discipline.teamSize === "number") {
    return discipline.teamSize;
  }
  if (discipline.teamSize === "all") {
    return delegation?.capacity ?? 5;
  }
  return 1;
}

/**
 * Compute official Olympic Medal Table:
 * PDF Rule:
 * - "Medallero en TV: cada podio grupal cuenta una vez."
 * - "Orden por oros, platas y bronces. Empate total: campeonato compartido."
 */
export function computeDelegationStandings(
  delegations: Delegation[],
  participants: Participant[],
  disciplines: Discipline[],
  medalAwards: MedalAward[]
): DelegationStanding[] {
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));

  const rawRows = delegations.map((delegation) => {
    const awards = medalAwards.filter((a) => a.delegationId === delegation.id);
    let gold = 0;
    let silver = 0;
    let bronze = 0;
    let prizeMxn = 0;

    for (const award of awards) {
      if (award.medal === "gold") gold += 1;
      else if (award.medal === "silver") silver += 1;
      else if (award.medal === "bronze") bronze += 1;

      const disc = disciplineMap.get(award.disciplineId);
      const recipients = getAwardRecipientCount(award, disc, delegation);
      prizeMxn += PRIZE_MXN[award.medal] * recipients;
    }

    const memberCount = participants.filter(
      (p) => p.delegationId === delegation.id
    ).length;

    return {
      delegation,
      gold,
      silver,
      bronze,
      totalMedals: gold + silver + bronze,
      prizeMxn,
      memberCount,
      awards,
    };
  });

  // Sort strictly by gold DESC, silver DESC, bronze DESC, then name ASC for deterministic display
  rawRows.sort((a, b) => {
    if (b.gold !== a.gold) return b.gold - a.gold;
    if (b.silver !== a.silver) return b.silver - a.silver;
    if (b.bronze !== a.bronze) return b.bronze - a.bronze;
    return a.delegation.name.localeCompare(b.delegation.name, "es");
  });

  // Assign standard Olympic competition ranking (1, 1, 3...) and flag ties
  const standings: DelegationStanding[] = [];
  for (let i = 0; i < rawRows.length; i++) {
    const curr = rawRows[i];
    const prev = i > 0 ? rawRows[i - 1] : null;
    const next = i < rawRows.length - 1 ? rawRows[i + 1] : null;

    const sameAsPrev =
      prev !== null &&
      prev.gold === curr.gold &&
      prev.silver === curr.silver &&
      prev.bronze === curr.bronze;

    const sameAsNext =
      next !== null &&
      next.gold === curr.gold &&
      next.silver === curr.silver &&
      next.bronze === curr.bronze;

    const rank = sameAsPrev ? standings[i - 1].rank : i + 1;
    const isTied = sameAsPrev || sameAsNext;

    standings.push({
      rank,
      isTied,
      ...curr,
    });
  }

  return standings;
}

/**
 * Compute individual participant medal & MXN leaderboard.
 */
export function computeParticipantStandings(
  participants: Participant[],
  delegations: Delegation[],
  medalAwards: MedalAward[]
): ParticipantStanding[] {
  const delegationMap = new Map(delegations.map((d) => [d.id, d]));
  const stats = new Map<string, ParticipantStanding>();

  for (const p of participants) {
    const del = p.delegationId ? delegationMap.get(p.delegationId) : undefined;
    stats.set(p.id, {
      participantId: p.id,
      name: p.name,
      delegationId: p.delegationId,
      delegationName: del?.name ?? "Sin delegación",
      delegationColor: del?.color ?? "#6B7280",
      gold: 0,
      silver: 0,
      bronze: 0,
      totalMedals: 0,
      prizeMxn: 0,
    });
  }

  for (const award of medalAwards) {
    for (const pid of award.participantIds) {
      const entry = stats.get(pid);
      if (!entry) continue;
      if (award.medal === "gold") entry.gold += 1;
      else if (award.medal === "silver") entry.silver += 1;
      else if (award.medal === "bronze") entry.bronze += 1;
      entry.totalMedals += 1;
      entry.prizeMxn += PRIZE_MXN[award.medal];
    }
  }

  return Array.from(stats.values())
    .filter((row) => row.totalMedals > 0)
    .sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      if (b.prizeMxn !== a.prizeMxn) return b.prizeMxn - a.prizeMxn;
      return a.name.localeCompare(b.name, "es");
    });
}

/**
 * Compute Abuelos Judge Rankings for Clavados & Batalla de Baile.
 * PDF Rule (Page 13):
 * - "Baile y clavados: promedio de los abuelos; desempate por entretenimiento o creatividad, respectivamente."
 */
export function computeJudgeRankings(
  disciplineId: "clavados" | "batalla-de-baile",
  delegations: Delegation[],
  judgeScores: JudgeScore[]
): JudgeRankingRow[] {
  const relevant = judgeScores.filter((s) => s.disciplineId === disciplineId);
  const byDelegation = new Map<string, JudgeScore[]>();

  for (const score of relevant) {
    const list = byDelegation.get(score.delegationId) ?? [];
    list.push(score);
    byDelegation.set(score.delegationId, list);
  }

  const rows = Array.from(byDelegation.entries())
    .map(([delegationId, scores]) => {
      const delegation = delegations.find((d) => d.id === delegationId);
      if (!delegation) return null;

      const averageTotal =
        scores.reduce(
          (sum, s) => sum + (s.creatividad + s.secondCriterion + s.thirdCriterion) / 3,
          0
        ) / scores.length;

      // Clavados tiebreaker: creatividad; Batalla de baile tiebreaker: entretenimiento (thirdCriterion)
      const tiebreakerAvg =
        disciplineId === "clavados"
          ? scores.reduce((sum, s) => sum + s.creatividad, 0) / scores.length
          : scores.reduce((sum, s) => sum + s.thirdCriterion, 0) / scores.length;

      return {
        delegation,
        averageTotal: Number(averageTotal.toFixed(2)),
        tiebreakerAvg: Number(tiebreakerAvg.toFixed(2)),
        judgeCount: scores.length,
        scores,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  rows.sort((a, b) => {
    if (b.averageTotal !== a.averageTotal) return b.averageTotal - a.averageTotal;
    if (b.tiebreakerAvg !== a.tiebreakerAvg) return b.tiebreakerAvg - a.tiebreakerAvg;
    return a.delegation.name.localeCompare(b.delegation.name, "es");
  });

  const ranked: JudgeRankingRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const curr = rows[i];
    const prev = i > 0 ? rows[i - 1] : null;
    const next = i < rows.length - 1 ? rows[i + 1] : null;

    const sameAsPrev =
      prev !== null &&
      prev.averageTotal === curr.averageTotal &&
      prev.tiebreakerAvg === curr.tiebreakerAvg;
    const sameAsNext =
      next !== null &&
      next.averageTotal === curr.averageTotal &&
      next.tiebreakerAvg === curr.tiebreakerAvg;

    ranked.push({
      rank: sameAsPrev ? ranked[i - 1].rank : i + 1,
      isTied: sameAsPrev || sameAsNext,
      ...curr,
    });
  }

  return ranked;
}

/**
 * Generate an official 11-team knockout bracket matching PDF Page 13:
 * "11 inscritos -> 8 cuartos -> 4 semifinal -> 2 final"
 * "3 preliminares y 5 pases directos. Partido por el bronce entre perdedores de semifinales."
 */
export function generateElevenTeamBracket(
  disciplineId: string,
  delegationIds: string[],
  shuffle: boolean = true
): BracketMatch[] {
  const ids = [...delegationIds];
  if (shuffle) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }

  const isPadel = disciplineId === "padel";

  // 6 teams play in 3 prelims; 5 teams receive direct byes to Quarterfinals
  const prelimTeams = ids.slice(0, 6);
  const byeTeams = ids.slice(6, 11);

  const matches: BracketMatch[] = [
    // 3 Prelims
    {
      id: `${disciplineId}-p1`,
      round: "prelim",
      matchNumber: 1,
      delegationAId: prelimTeams[0] ?? null,
      delegationBId: prelimTeams[1] ?? null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
    {
      id: `${disciplineId}-p2`,
      round: "prelim",
      matchNumber: 2,
      delegationAId: prelimTeams[2] ?? null,
      delegationBId: prelimTeams[3] ?? null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    },
    {
      id: `${disciplineId}-p3`,
      round: "prelim",
      matchNumber: 3,
      delegationAId: prelimTeams[4] ?? null,
      delegationBId: prelimTeams[5] ?? null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
    // 4 Quarterfinals (5 byes + 3 prelim winners)
    {
      id: `${disciplineId}-q1`,
      round: "quarter",
      matchNumber: 4,
      delegationAId: byeTeams[0] ?? null,
      delegationBId: null, // Winner P1
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
    {
      id: `${disciplineId}-q2`,
      round: "quarter",
      matchNumber: 5,
      delegationAId: byeTeams[1] ?? null,
      delegationBId: null, // Winner P2
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    },
    {
      id: `${disciplineId}-q3`,
      round: "quarter",
      matchNumber: 6,
      delegationAId: byeTeams[2] ?? null,
      delegationBId: null, // Winner P3
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
    {
      id: `${disciplineId}-q4`,
      round: "quarter",
      matchNumber: 7,
      delegationAId: byeTeams[3] ?? null,
      delegationBId: byeTeams[4] ?? null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    },
    // 2 Semifinals
    {
      id: `${disciplineId}-s1`,
      round: "semi",
      matchNumber: 8,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
    {
      id: `${disciplineId}-s2`,
      round: "semi",
      matchNumber: 9,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    },
    // Bronze Match
    {
      id: `${disciplineId}-bronze`,
      round: "bronze",
      matchNumber: 10,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    },
    // Final
    {
      id: `${disciplineId}-final`,
      round: "final",
      matchNumber: 11,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 1" : undefined,
    },
  ];

  return matches;
}

/**
 * Propagate winners (and semifinal losers to bronze match) across an 11-team bracket.
 * Clears stale downstream winners whenever an upstream change removes the recorded winner
 * from a match's participants.
 */
export function propagateBracketWinners(matches: BracketMatch[]): BracketMatch[] {
  const byNumber = new Map(matches.map((m) => [m.matchNumber, { ...m }]));

  const sanitizeWinner = (m: BracketMatch | undefined) => {
    if (!m || !m.winnerId) return;
    if (m.winnerId !== m.delegationAId && m.winnerId !== m.delegationBId) {
      m.winnerId = null;
    }
  };

  const getWinner = (num: number) => {
    const m = byNumber.get(num);
    sanitizeWinner(m);
    return m?.winnerId ?? null;
  };

  const getLoser = (num: number) => {
    const m = byNumber.get(num);
    sanitizeWinner(m);
    if (!m || !m.winnerId) return null;
    if (m.winnerId === m.delegationAId) return m.delegationBId;
    if (m.winnerId === m.delegationBId) return m.delegationAId;
    return null;
  };

  // Prelims -> Quarters
  const q1 = byNumber.get(4);
  if (q1) {
    q1.delegationBId = getWinner(1);
    sanitizeWinner(q1);
  }
  const q2 = byNumber.get(5);
  if (q2) {
    q2.delegationBId = getWinner(2);
    sanitizeWinner(q2);
  }
  const q3 = byNumber.get(6);
  if (q3) {
    q3.delegationBId = getWinner(3);
    sanitizeWinner(q3);
  }
  sanitizeWinner(byNumber.get(7));

  // Quarters -> Semis
  const s1 = byNumber.get(8);
  if (s1) {
    s1.delegationAId = getWinner(4);
    s1.delegationBId = getWinner(5);
    sanitizeWinner(s1);
  }
  const s2 = byNumber.get(9);
  if (s2) {
    s2.delegationAId = getWinner(6);
    s2.delegationBId = getWinner(7);
    sanitizeWinner(s2);
  }

  // Semis -> Bronze & Final
  const bronze = byNumber.get(10);
  if (bronze) {
    bronze.delegationAId = getLoser(8);
    bronze.delegationBId = getLoser(9);
    sanitizeWinner(bronze);
  }
  const finalMatch = byNumber.get(11);
  if (finalMatch) {
    finalMatch.delegationAId = getWinner(8);
    finalMatch.delegationBId = getWinner(9);
    sanitizeWinner(finalMatch);
  }

  return Array.from(byNumber.values()).sort((a, b) => a.matchNumber - b.matchNumber);
}
