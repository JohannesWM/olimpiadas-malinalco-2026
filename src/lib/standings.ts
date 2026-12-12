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
 * Generate a universal single-elimination knockout bracket for 2..16 teams.
 * For 11 teams, matches the exact PDF Page 13 structure:
 * "11 inscritos -> 8 cuartos -> 4 semifinal -> 2 final (3 prelims + 5 byes + bronze match)".
 */
export function generateKnockoutBracket(
  disciplineId: string,
  delegationIds: string[],
  shuffle: boolean = true
): BracketMatch[] {
  const ids = [...delegationIds].slice(0, 16);
  if (ids.length < 2) {
    return [];
  }

  if (shuffle) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }

  const isPadel = disciplineId === "padel";
  const courtFor = (idx: number) =>
    isPadel ? (idx % 2 === 0 ? "Cancha 1" : "Cancha 2") : undefined;

  const n = ids.length;
  // Largest power of 2 <= min(n, 8) (2, 4, or 8) so rounds always map cleanly to prelim/quarter/semi/final
  let p = 2;
  while (p * 2 <= n && p * 2 <= 8) {
    p *= 2;
  }

  const prelimCount = n - p;
  const prelimTeams = ids.slice(0, prelimCount * 2);
  const byeTeams = ids.slice(prelimCount * 2);

  const prelimMatches: BracketMatch[] = [];
  for (let i = 0; i < prelimCount; i++) {
    prelimMatches.push({
      id: `${disciplineId}-p${i + 1}`,
      round: "prelim",
      matchNumber: 0,
      delegationAId: prelimTeams[i * 2] ?? null,
      delegationBId: prelimTeams[i * 2 + 1] ?? null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: courtFor(i),
    });
  }

  type RoundKey = "quarter" | "semi" | "final";
  const roundOrder: RoundKey[] =
    p === 16
      ? ["quarter", "semi", "final"] // 16-team starts with round of 16? Keep <=15 in quarter+prelim
      : p === 8
      ? ["quarter", "semi", "final"]
      : p === 4
      ? ["semi", "final"]
      : ["final"];

  const rounds: { round: RoundKey; matches: BracketMatch[] }[] = [];
  let matchCountInRound = p / 2;
  for (const r of roundOrder) {
    const roundMatches: BracketMatch[] = [];
    for (let i = 0; i < matchCountInRound; i++) {
      const prefix = r === "quarter" ? "q" : r === "semi" ? "s" : "final";
      const id =
        r === "final" ? `${disciplineId}-final` : `${disciplineId}-${prefix}${i + 1}`;
      roundMatches.push({
        id,
        round: r,
        matchNumber: 0,
        delegationAId: null,
        delegationBId: null,
        scoreA: "",
        scoreB: "",
        winnerId: null,
        court: courtFor(i),
      });
    }
    rounds.push({ round: r, matches: roundMatches });
    matchCountInRound = Math.max(1, matchCountInRound / 2);
  }

  // Place bye teams and link prelim winners into the first main round
  const firstMain = rounds[0].matches;
  const byeQueue = [...byeTeams];
  for (let i = 0; i < firstMain.length && byeQueue.length > 0; i++) {
    firstMain[i].delegationAId = byeQueue.shift() ?? null;
  }
  for (let i = firstMain.length - 1; i >= 0 && byeQueue.length > 0; i--) {
    if (!firstMain[i].delegationBId) {
      firstMain[i].delegationBId = byeQueue.shift() ?? null;
    }
  }
  // Link prelim winners into remaining open slots
  let prelimCursor = 0;
  for (let i = 0; i < firstMain.length && prelimCursor < prelimMatches.length; i++) {
    if (!firstMain[i].delegationBId) {
      prelimMatches[prelimCursor].nextMatchId = firstMain[i].id;
      prelimMatches[prelimCursor].nextSlot = "B";
      prelimCursor++;
    }
  }
  for (let i = 0; i < firstMain.length && prelimCursor < prelimMatches.length; i++) {
    if (!firstMain[i].delegationAId) {
      prelimMatches[prelimCursor].nextMatchId = firstMain[i].id;
      prelimMatches[prelimCursor].nextSlot = "A";
      prelimCursor++;
    }
  }

  // Link main rounds together
  for (let rIdx = 0; rIdx < rounds.length - 1; rIdx++) {
    const curr = rounds[rIdx].matches;
    const next = rounds[rIdx + 1].matches;
    for (let i = 0; i < curr.length; i++) {
      const target = next[Math.floor(i / 2)];
      curr[i].nextMatchId = target.id;
      curr[i].nextSlot = i % 2 === 0 ? "A" : "B";
    }
  }

  // Add Bronze match whenever there are semifinals (n >= 4)
  const semiRound = rounds.find((r) => r.round === "semi");
  let bronzeMatch: BracketMatch | null = null;
  if (semiRound && semiRound.matches.length === 2) {
    bronzeMatch = {
      id: `${disciplineId}-bronze`,
      round: "bronze",
      matchNumber: 0,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha 2" : undefined,
    };
    semiRound.matches[0].loserNextMatchId = bronzeMatch.id;
    semiRound.matches[0].loserNextSlot = "A";
    semiRound.matches[1].loserNextMatchId = bronzeMatch.id;
    semiRound.matches[1].loserNextSlot = "B";
  }

  // Assemble ordered match list (Prelims -> Quarters -> Semis -> Bronze -> Final)
  const ordered: BracketMatch[] = [...prelimMatches];
  for (const r of rounds) {
    if (r.round === "final" && bronzeMatch) {
      ordered.push(bronzeMatch);
    }
    ordered.push(...r.matches);
  }

  ordered.forEach((m, idx) => {
    m.matchNumber = idx + 1;
  });

  return ordered;
}

export function generateElevenTeamBracket(
  disciplineId: string,
  delegationIds: string[],
  shuffle: boolean = true
): BracketMatch[] {
  return generateKnockoutBracket(disciplineId, delegationIds, shuffle);
}

/**
 * Propagate winners (and semifinal losers to bronze match) across any knockout bracket.
 * Clears stale downstream winners whenever an upstream change removes the recorded winner
 * from a match's participants.
 */
export function propagateBracketWinners(matches: BracketMatch[]): BracketMatch[] {
  const ordered = [...matches]
    .map((m) => ({ ...m }))
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const byId = new Map(ordered.map((m) => [m.id, m]));
  const hasGraphLinks = ordered.some((m) => Boolean(m.nextMatchId));

  const sanitizeWinner = (m: BracketMatch | undefined) => {
    if (!m || !m.winnerId) return;
    if (m.winnerId !== m.delegationAId && m.winnerId !== m.delegationBId) {
      m.winnerId = null;
    }
  };

  if (hasGraphLinks) {
    for (const m of ordered) {
      sanitizeWinner(m);
      const winner = m.winnerId ?? null;
      const loser =
        winner === m.delegationAId
          ? m.delegationBId
          : winner === m.delegationBId
          ? m.delegationAId
          : null;

      if (m.nextMatchId) {
        const nextMatch = byId.get(m.nextMatchId);
        if (nextMatch) {
          if (m.nextSlot === "A") nextMatch.delegationAId = winner;
          else nextMatch.delegationBId = winner;
          sanitizeWinner(nextMatch);
        }
      }

      if (m.loserNextMatchId) {
        const loserNext = byId.get(m.loserNextMatchId);
        if (loserNext) {
          if (m.loserNextSlot === "A") loserNext.delegationAId = loser;
          else loserNext.delegationBId = loser;
          sanitizeWinner(loserNext);
        }
      }
    }
    return ordered;
  }

  // Legacy fallback for saved 11-team brackets without explicit nextMatchId links
  const byNumber = new Map(ordered.map((m) => [m.matchNumber, m]));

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
