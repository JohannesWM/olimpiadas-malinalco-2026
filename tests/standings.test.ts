import { describe, expect, it } from "vitest";
import {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  FOOTBALL_ALLIANCES,
  MEDAL_POINTS,
} from "@/lib/constants";
import {
  computeDelegationStandings,
  computeJudgeRankings,
  computeParticipantStandings,
  generateKnockoutBracket,
  generatePresetBracket,
  propagateBracketWinners,
} from "@/lib/standings";
import type { JudgeScore, MedalAward, Participant } from "@/lib/types";

describe("standings and Malinalco 26 Dic 2026 rules", () => {
  it("ranks strictly by total points (Oro 100, Plata 50, Bronce 20) with Gold/Silver/Bronze tiebreakers and shared ranks", () => {
    expect(MEDAL_POINTS).toEqual({ gold: 100, silver: 50, bronze: 20 });

    const awards: MedalAward[] = [
      // team-2: 2 Silver + 1 Bronze = 120 pts -> MUST rank #1 ahead of 1 Gold (100 pts)
      {
        id: "m1",
        disciplineId: "100-metros",
        delegationId: "team-2",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T12:50:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "m2",
        disciplineId: "natacion",
        delegationId: "team-2",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T14:00:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "m3",
        disciplineId: "escalada",
        delegationId: "team-2",
        medal: "bronze",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T13:20:00Z",
        awardedBy: "Johannes W",
      },
      // team-1: 1 Gold = 100 pts -> tied #2 with team-3
      {
        id: "m4",
        disciplineId: "100-metros",
        delegationId: "team-1",
        medal: "gold",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T12:50:00Z",
        awardedBy: "Johannes W",
      },
      // team-3: 1 Gold = 100 pts -> tied #2 with team-1
      {
        id: "m5",
        disciplineId: "natacion",
        delegationId: "team-3",
        medal: "gold",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T14:00:00Z",
        awardedBy: "Johannes W",
      },
      // team-4: 2 Silver = 100 pts -> ranks #4 (same points as team-1/3, fewer golds)
      {
        id: "m6",
        disciplineId: "slackline",
        delegationId: "team-4",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T11:10:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "m7",
        disciplineId: "salto-de-longitud",
        delegationId: "team-4",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T12:40:00Z",
        awardedBy: "Johannes W",
      },
    ];

    const standings = computeDelegationStandings(
      DEFAULT_DELEGATIONS,
      [],
      DEFAULT_DISCIPLINES,
      awards
    );

    expect(standings[0].delegation.id).toBe("team-2");
    expect(standings[0].points).toBe(120);
    expect(standings[0].rank).toBe(1);
    expect(standings[0].isTied).toBe(false);

    expect(standings[1].rank).toBe(2);
    expect(standings[1].isTied).toBe(true);
    expect(standings[1].points).toBe(100);
    expect(standings[2].rank).toBe(2);
    expect(standings[2].isTied).toBe(true);
    expect(standings[2].points).toBe(100);

    expect(standings[3].delegation.id).toBe("team-4");
    expect(standings[3].rank).toBe(4);
    expect(standings[3].points).toBe(100);
    expect(standings[3].gold).toBe(0);
    expect(standings[3].silver).toBe(2);
  });

  it("computes individual participant points accurately", () => {
    const participants: Participant[] = [
      {
        id: "p1",
        name: "Johannes",
        normalizedName: "johannes",
        delegationId: "team-1",
        ageGroup: "adulto",
        isCaptain: false,
        disciplineIds: ["padel", "carrera-3km"],
        createdAt: "2026-12-26T09:00:00Z",
      },
      {
        id: "p2",
        name: "Adriana",
        normalizedName: "adriana",
        delegationId: "team-1",
        ageGroup: "adulto",
        isCaptain: false,
        disciplineIds: ["padel"],
        createdAt: "2026-12-26T09:00:00Z",
      },
    ];

    const awards: MedalAward[] = [
      {
        id: "a1",
        disciplineId: "padel",
        delegationId: "team-1",
        medal: "gold",
        participantIds: ["p1", "p2"],
        participantNames: ["Johannes", "Adriana"],
        awardedAt: "2026-12-26T18:50:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "a2",
        disciplineId: "carrera-3km",
        delegationId: "team-1",
        medal: "bronze",
        participantIds: ["p1"],
        participantNames: ["Johannes"],
        awardedAt: "2026-12-26T12:20:00Z",
        awardedBy: "Johannes W",
      },
    ];

    const individual = computeParticipantStandings(
      participants,
      DEFAULT_DELEGATIONS,
      awards
    );
    expect(individual).toHaveLength(2);
    expect(individual[0].name).toBe("Johannes");
    expect(individual[0].points).toBe(120);
    expect(individual[1].name).toBe("Adriana");
    expect(individual[1].points).toBe(100);
  });

  it("computes Dance Battle 4-criterion AI judge rankings with espectaculo tiebreaker", () => {
    const scores: JudgeScore[] = [
      {
        id: "j1",
        disciplineId: "dance-battle",
        delegationId: "team-1",
        judgeName: "Juez IA",
        ritmo: 9,
        creatividad: 9,
        tecnica: 8,
        espectaculo: 6, // avg 8.0, espectaculo 6
        createdAt: "2026-12-26T19:10:00Z",
      },
      {
        id: "j2",
        disciplineId: "dance-battle",
        delegationId: "team-2",
        judgeName: "Juez IA",
        ritmo: 7,
        creatividad: 7,
        tecnica: 8,
        espectaculo: 10, // avg 8.0, espectaculo 10 -> wins tiebreaker
        createdAt: "2026-12-26T19:12:00Z",
      },
    ];

    const ranking = computeJudgeRankings(
      "dance-battle",
      DEFAULT_DELEGATIONS,
      scores
    );
    expect(ranking[0].delegation.id).toBe("team-2");
    expect(ranking[0].averageTotal).toBe(8);
    expect(ranking[0].tiebreakerAvg).toBe(10);
    expect(ranking[0].rank).toBe(1);
    expect(ranking[1].delegation.id).toBe("team-1");
    expect(ranking[1].rank).toBe(2);
  });

  it("generates all 5 official PDF preset brackets with exact pairings and propagates Fútbol alliances", () => {
    const ppt = generatePresetBracket("piedra-papel-tijera");
    expect(ppt).toHaveLength(8);
    expect(ppt.slice(0, 4).map((m) => [m.delegationAId, m.delegationBId])).toEqual([
      ["team-1", "team-8"],
      ["team-4", "team-5"],
      ["team-2", "team-7"],
      ["team-3", "team-6"],
    ]);

    const lanza = generatePresetBracket("lanzacostales");
    expect(lanza).toHaveLength(8);
    expect(lanza.slice(0, 4).map((m) => [m.delegationAId, m.delegationBId])).toEqual([
      ["team-2", "team-4"],
      ["team-1", "team-7"],
      ["team-3", "team-5"],
      ["team-6", "team-8"],
    ]);

    const padel = generatePresetBracket("padel");
    expect(padel).toHaveLength(8);
    expect(padel.slice(0, 4).map((m) => [m.delegationAId, m.delegationBId])).toEqual([
      ["team-1", "team-5"],
      ["team-3", "team-7"],
      ["team-2", "team-8"],
      ["team-4", "team-6"],
    ]);

    const badminton = generatePresetBracket("badminton");
    expect(badminton).toHaveLength(8);
    expect(
      badminton.slice(0, 4).map((m) => [m.delegationAId, m.delegationBId])
    ).toEqual([
      ["team-1", "team-3"],
      ["team-2", "team-6"],
      ["team-4", "team-8"],
      ["team-5", "team-7"],
    ]);

    let futbol = generatePresetBracket("futbol");
    expect(futbol).toHaveLength(4);
    expect(futbol[0].scheduledTime).toBe("16:00");
    expect(futbol[1].scheduledTime).toBe("16:20");
    expect(futbol[2].scheduledTime).toBe("16:40");
    expect(futbol[3].scheduledTime).toBe("17:00");
    expect(futbol[0].delegationAId).toBe(FOOTBALL_ALLIANCES[0].id);
    expect(futbol[0].delegationBId).toBe(FOOTBALL_ALLIANCES[1].id);

    // Semis winners -> Final, losers -> Bronze
    futbol[0].winnerId = "futbol-azul";
    futbol[1].winnerId = "futbol-verde";
    futbol = propagateBracketWinners(futbol);
    expect(futbol[2].delegationAId).toBe("futbol-rojo");
    expect(futbol[2].delegationBId).toBe("futbol-amarillo");
    expect(futbol[3].delegationAId).toBe("futbol-azul");
    expect(futbol[3].delegationBId).toBe("futbol-verde");

    // Pick final winner, then flip semi 1 winner -> final winner cleared
    futbol[3].winnerId = "futbol-azul";
    futbol[0].winnerId = "futbol-rojo";
    futbol = propagateBracketWinners(futbol);
    expect(futbol[2].delegationAId).toBe("futbol-azul");
    expect(futbol[3].delegationAId).toBe("futbol-rojo");
    expect(futbol[3].winnerId).toBeNull();
  });

  it("supports universal 8-team, 6-team, and 4-team random knockout brackets with stale-winner clearing", () => {
    const eightIds = DEFAULT_DELEGATIONS.map((d) => d.id);
    let eight = generateKnockoutBracket("padel", eightIds, false);
    expect(eight).toHaveLength(8);
    expect(eight.filter((m) => m.round === "quarter")).toHaveLength(4);
    expect(eight.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(eight.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(eight.filter((m) => m.round === "final")).toHaveLength(1);

    eight[0].winnerId = eight[0].delegationAId;
    eight[1].winnerId = eight[1].delegationAId;
    eight[2].winnerId = eight[2].delegationAId;
    eight[3].winnerId = eight[3].delegationAId;
    eight = propagateBracketWinners(eight);

    eight[4].winnerId = eight[4].delegationAId;
    eight[5].winnerId = eight[5].delegationBId;
    eight = propagateBracketWinners(eight);
    expect(eight[6].delegationAId).toBe(eight[4].delegationBId);
    expect(eight[7].delegationAId).toBe(eight[4].winnerId);

    eight[0].winnerId = eight[0].delegationBId;
    eight = propagateBracketWinners(eight);
    expect(eight[4].winnerId).toBeNull();
    expect(eight[6].delegationAId).toBeNull();
    expect(eight[7].delegationAId).toBeNull();

    const sixIds = DEFAULT_DELEGATIONS.slice(0, 6).map((d) => d.id);
    const six = generateKnockoutBracket("badminton", sixIds, false);
    expect(six).toHaveLength(6);
    expect(six.filter((m) => m.round === "prelim")).toHaveLength(2);
    expect(six.filter((m) => m.round === "semi")).toHaveLength(2);

    const fourIds = DEFAULT_DELEGATIONS.slice(0, 4).map((d) => d.id);
    const four = generateKnockoutBracket("lanzacostales", fourIds, false);
    expect(four).toHaveLength(4);
    expect(four.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(four.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(four.filter((m) => m.round === "final")).toHaveLength(1);
  });
});
