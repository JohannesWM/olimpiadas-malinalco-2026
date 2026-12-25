import {
  FOOTBALL_ALLIANCES,
  MEDAL_POINTS,
  OFFICIAL_QUARTER_PAIRINGS,
} from "./constants";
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
 * Compute official Olympic points standings (Malinalco 26 Dic 2026):
 * - ORO = 100 pts, PLATA = 50 pts, BRONCE = 20 pts
 * - "Gana el equipo con mayor puntuación total."
 */
export function computeDelegationStandings(
  delegations: Delegation[],
  participants: Participant[],
  _disciplines: Discipline[],
  medalAwards: MedalAward[]
): DelegationStanding[] {
  const rawRows = delegations.map((delegation) => {
    const awards = medalAwards.filter((a) => a.delegationId === delegation.id);
    let gold = 0;
    let silver = 0;
    let bronze = 0;
    let points = 0;

    for (const award of awards) {
      if (award.medal === "gold") gold += 1;
      else if (award.medal === "silver") silver += 1;
      else if (award.medal === "bronze") bronze += 1;
      points += MEDAL_POINTS[award.medal];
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
      points,
      memberCount,
      awards,
    };
  });

  // Sort strictly by points DESC, then gold/silver/bronze DESC, then name ASC
  rawRows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gold !== a.gold) return b.gold - a.gold;
    if (b.silver !== a.silver) return b.silver - a.silver;
    if (b.bronze !== a.bronze) return b.bronze - a.bronze;
    return a.delegation.name.localeCompare(b.delegation.name, "es");
  });

  const standings: DelegationStanding[] = [];
  for (let i = 0; i < rawRows.length; i++) {
    const curr = rawRows[i];
    const prev = i > 0 ? rawRows[i - 1] : null;
    const next = i < rawRows.length - 1 ? rawRows[i + 1] : null;

    const sameAsPrev =
      prev !== null &&
      prev.points === curr.points &&
      prev.gold === curr.gold &&
      prev.silver === curr.silver &&
      prev.bronze === curr.bronze;

    const sameAsNext =
      next !== null &&
      next.points === curr.points &&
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
 * Compute individual participant medal & points leaderboard.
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
      delegationName: del?.name ?? "Sin equipo",
      delegationColor: del?.color ?? "#6B7280",
      gold: 0,
      silver: 0,
      bronze: 0,
      totalMedals: 0,
      points: 0,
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
      entry.points += MEDAL_POINTS[award.medal];
    }
  }

  return Array.from(stats.values())
    .filter((row) => row.totalMedals > 0)
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return a.name.localeCompare(b.name, "es");
    });
}

/**
 * Compute AI Judge Rankings for Dance Battle (4 criteria: ritmo, creatividad, tecnica, espectaculo).
 * Tiebreaker: espectaculo average.
 */
export function computeJudgeRankings(
  disciplineId: "dance-battle",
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
          (sum, s) =>
            sum + (s.ritmo + s.creatividad + s.tecnica + s.espectaculo) / 4,
          0
        ) / scores.length;

      const tiebreakerAvg =
        scores.reduce((sum, s) => sum + s.espectaculo, 0) / scores.length;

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
    if (b.tiebreakerAvg !== a.tiebreakerAvg)
      return b.tiebreakerAvg - a.tiebreakerAvg;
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
 * Generate the exact official PDF bracket for any of the 5 bracket disciplines (Pages 4–6).
 */
export function generatePresetBracket(disciplineId: string): BracketMatch[] {
  if (disciplineId === "futbol") {
    const [azul, rojo, verde, amarillo] = FOOTBALL_ALLIANCES;
    return [
      {
        id: "futbol-s1",
        round: "semi",
        matchNumber: 1,
        delegationAId: azul.id,
        delegationBId: rojo.id,
        scoreA: "",
        scoreB: "",
        winnerId: null,
        scheduledTime: "16:00",
        nextMatchId: "futbol-final",
        nextSlot: "A",
        loserNextMatchId: "futbol-bronze",
        loserNextSlot: "A",
      },
      {
        id: "futbol-s2",
        round: "semi",
        matchNumber: 2,
        delegationAId: verde.id,
        delegationBId: amarillo.id,
        scoreA: "",
        scoreB: "",
        winnerId: null,
        scheduledTime: "16:20",
        nextMatchId: "futbol-final",
        nextSlot: "B",
        loserNextMatchId: "futbol-bronze",
        loserNextSlot: "B",
      },
      {
        id: "futbol-bronze",
        round: "bronze",
        matchNumber: 3,
        delegationAId: null,
        delegationBId: null,
        scoreA: "",
        scoreB: "",
        winnerId: null,
        scheduledTime: "16:40",
      },
      {
        id: "futbol-final",
        round: "final",
        matchNumber: 4,
        delegationAId: null,
        delegationBId: null,
        scoreA: "",
        scoreB: "",
        winnerId: null,
        scheduledTime: "17:00",
      },
    ];
  }

  const pairings =
    OFFICIAL_QUARTER_PAIRINGS[
      disciplineId as keyof typeof OFFICIAL_QUARTER_PAIRINGS
    ];
  if (!pairings) return [];

  const isPadel = disciplineId === "padel";
  const isBadminton = disciplineId === "badminton";

  return [
    {
      id: `${disciplineId}-q1`,
      round: "quarter",
      matchNumber: 1,
      delegationAId: pairings[0][0],
      delegationBId: pairings[0][1],
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 1" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-s1`,
      nextSlot: "A",
    },
    {
      id: `${disciplineId}-q2`,
      round: "quarter",
      matchNumber: 2,
      delegationAId: pairings[1][0],
      delegationBId: pairings[1][1],
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 2" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-s1`,
      nextSlot: "B",
    },
    {
      id: `${disciplineId}-q3`,
      round: "quarter",
      matchNumber: 3,
      delegationAId: pairings[2][0],
      delegationBId: pairings[2][1],
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 1" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-s2`,
      nextSlot: "A",
    },
    {
      id: `${disciplineId}-q4`,
      round: "quarter",
      matchNumber: 4,
      delegationAId: pairings[3][0],
      delegationBId: pairings[3][1],
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 2" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-s2`,
      nextSlot: "B",
    },
    {
      id: `${disciplineId}-s1`,
      round: "semi",
      matchNumber: 5,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 1" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-final`,
      nextSlot: "A",
      loserNextMatchId: `${disciplineId}-bronze`,
      loserNextSlot: "A",
    },
    {
      id: `${disciplineId}-s2`,
      round: "semi",
      matchNumber: 6,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 2" : isBadminton ? "Cancha Bádminton" : undefined,
      nextMatchId: `${disciplineId}-final`,
      nextSlot: "B",
      loserNextMatchId: `${disciplineId}-bronze`,
      loserNextSlot: "B",
    },
    {
      id: `${disciplineId}-bronze`,
      round: "bronze",
      matchNumber: 7,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 2" : isBadminton ? "Cancha Bádminton" : undefined,
    },
    {
      id: `${disciplineId}-final`,
      round: "final",
      matchNumber: 8,
      delegationAId: null,
      delegationBId: null,
      scoreA: "",
      scoreB: "",
      winnerId: null,
      court: isPadel ? "Cancha Pádel 1" : isBadminton ? "Cancha Bádminton" : undefined,
    },
  ];
}

/**
 * Generate a universal single-elimination knockout bracket for 2..16 teams.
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
  const isBadminton = disciplineId === "badminton";
  const courtFor = (idx: number) =>
    isPadel
      ? idx % 2 === 0
        ? "Cancha Pádel 1"
        : "Cancha Pádel 2"
      : isBadminton
      ? "Cancha Bádminton"
      : undefined;

  const n = ids.length;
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
    p === 8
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
        r === "final"
          ? `${disciplineId}-final`
          : `${disciplineId}-${prefix}${i + 1}`;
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
  let prelimCursor = 0;
  for (
    let i = 0;
    i < firstMain.length && prelimCursor < prelimMatches.length;
    i++
  ) {
    if (!firstMain[i].delegationBId) {
      prelimMatches[prelimCursor].nextMatchId = firstMain[i].id;
      prelimMatches[prelimCursor].nextSlot = "B";
      prelimCursor++;
    }
  }
  for (
    let i = 0;
    i < firstMain.length && prelimCursor < prelimMatches.length;
    i++
  ) {
    if (!firstMain[i].delegationAId) {
      prelimMatches[prelimCursor].nextMatchId = firstMain[i].id;
      prelimMatches[prelimCursor].nextSlot = "A";
      prelimCursor++;
    }
  }

  for (let rIdx = 0; rIdx < rounds.length - 1; rIdx++) {
    const curr = rounds[rIdx].matches;
    const next = rounds[rIdx + 1].matches;
    for (let i = 0; i < curr.length; i++) {
      const target = next[Math.floor(i / 2)];
      curr[i].nextMatchId = target.id;
      curr[i].nextSlot = i % 2 === 0 ? "A" : "B";
    }
  }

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
      court: isPadel
        ? "Cancha Pádel 2"
        : isBadminton
        ? "Cancha Bádminton"
        : undefined,
    };
    semiRound.matches[0].loserNextMatchId = bronzeMatch.id;
    semiRound.matches[0].loserNextSlot = "A";
    semiRound.matches[1].loserNextMatchId = bronzeMatch.id;
    semiRound.matches[1].loserNextSlot = "B";
  }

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

/**
 * Propagate winners (and semifinal losers to bronze match) across any knockout bracket.
 * Clears stale downstream winners whenever an upstream change removes the recorded winner.
 */
export function propagateBracketWinners(matches: BracketMatch[]): BracketMatch[] {
  const ordered = [...matches]
    .map((m) => ({ ...m }))
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const byId = new Map(ordered.map((m) => [m.id, m]));

  const sanitizeWinner = (m: BracketMatch | undefined) => {
    if (!m || !m.winnerId) return;
    if (m.winnerId !== m.delegationAId && m.winnerId !== m.delegationBId) {
      m.winnerId = null;
    }
  };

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

/**
 * Resolve display metadata for either a regular delegation ("team-1") or a Fútbol alliance ("futbol-azul").
 */
export function resolveBracketSide(
  id: string | null,
  delegations: Delegation[]
): { name: string; shortName: string; color: string; flagEmoji: string; label?: string } | null {
  if (!id) return null;
  const del = delegations.find((d) => d.id === id);
  if (del) {
    return {
      name: del.name,
      shortName: del.shortName,
      color: del.color,
      flagEmoji: del.flagEmoji,
    };
  }
  const alliance = FOOTBALL_ALLIANCES.find((a) => a.id === id);
  if (alliance) {
    return {
      name: `${alliance.name} (${alliance.label})`,
      shortName: alliance.shortName,
      color: alliance.color,
      flagEmoji: "⚽",
      label: alliance.label,
    };
  }
  return null;
}
