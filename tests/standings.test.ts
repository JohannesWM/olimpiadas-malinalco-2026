import { describe, expect, it } from "vitest";
import { DEFAULT_DELEGATIONS, DEFAULT_DISCIPLINES } from "@/lib/seed-data";
import {
  computeDelegationStandings,
  computeJudgeRankings,
  computeParticipantStandings,
  generateElevenTeamBracket,
  generateKnockoutBracket,
  propagateBracketWinners,
} from "@/lib/standings";
import type { JudgeScore, MedalAward, Participant } from "@/lib/types";

describe("standings and Olympic rules", () => {
  it("ranks strictly by Gold > Silver > Bronze with shared ranks on exact ties", () => {
    const awards: MedalAward[] = [
      // del-01: 1 Gold ($100)
      {
        id: "m1",
        disciplineId: "100-metros",
        delegationId: "del-01",
        medal: "gold",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T10:00:00Z",
        awardedBy: "Johannes W",
      },
      // del-02: 1 Gold ($100) -> exact tie for 1st with del-01
      {
        id: "m2",
        disciplineId: "natacion",
        delegationId: "del-02",
        medal: "gold",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T16:00:00Z",
        awardedBy: "Johannes W",
      },
      // del-03: 0 Gold, 3 Silver -> must rank 3rd (after tied 1st & 1st)
      {
        id: "m3",
        disciplineId: "100-metros",
        delegationId: "del-03",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T10:00:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "m4",
        disciplineId: "natacion",
        delegationId: "del-03",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T16:00:00Z",
        awardedBy: "Johannes W",
      },
      {
        id: "m5",
        disciplineId: "escalada",
        delegationId: "del-03",
        medal: "silver",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T13:30:00Z",
        awardedBy: "Johannes W",
      },
    ];

    const standings = computeDelegationStandings(
      DEFAULT_DELEGATIONS,
      [],
      DEFAULT_DISCIPLINES,
      awards
    );

    expect(standings[0].rank).toBe(1);
    expect(standings[0].isTied).toBe(true);
    expect(standings[1].rank).toBe(1);
    expect(standings[1].isTied).toBe(true);
    expect(standings[2].delegation.id).toBe("del-03");
    expect(standings[2].rank).toBe(3);
    expect(standings[2].isTied).toBe(false);
    expect(standings[2].silver).toBe(3);
  });

  it("calculates MXN prize pool accurately for individual, group, and 6-person Estimación teams", () => {
    const participants: Participant[] = [
      {
        id: "p1",
        name: "Ana",
        normalizedName: "ana",
        delegationId: "del-01",
        ageGroup: "adulto",
        isCaptain: true,
        disciplineIds: ["futbol"],
        createdAt: "2026-12-25T18:00:00Z",
      },
      {
        id: "p2",
        name: "Luis",
        normalizedName: "luis",
        delegationId: "del-01",
        ageGroup: "adulto",
        isCaptain: false,
        disciplineIds: ["futbol"],
        createdAt: "2026-12-25T18:00:00Z",
      },
    ];

    const awards: MedalAward[] = [
      // Fútbol (4 personas base) with 2 tagged participants -> $100 * 2 = $200
      {
        id: "a1",
        disciplineId: "futbol",
        delegationId: "del-01",
        medal: "gold",
        participantIds: ["p1", "p2"],
        participantNames: ["Ana", "Luis"],
        awardedAt: "2026-12-26T13:00:00Z",
        awardedBy: "Johannes W",
      },
      // Estimación ("all") won by del-10 (capacity 6) -> $100 * 6 = $600
      {
        id: "a2",
        disciplineId: "estimacion",
        delegationId: "del-10",
        medal: "gold",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T10:45:00Z",
        awardedBy: "Johannes W",
      },
      // Dardos (3 personas base) bronze -> $20 * 3 = $60
      {
        id: "a3",
        disciplineId: "dardos",
        delegationId: "del-02",
        medal: "bronze",
        participantIds: [],
        participantNames: [],
        awardedAt: "2026-12-26T14:20:00Z",
        awardedBy: "Johannes W",
      },
    ];

    const standings = computeDelegationStandings(
      DEFAULT_DELEGATIONS,
      participants,
      DEFAULT_DISCIPLINES,
      awards
    );

    const del01 = standings.find((s) => s.delegation.id === "del-01");
    const del10 = standings.find((s) => s.delegation.id === "del-10");
    const del02 = standings.find((s) => s.delegation.id === "del-02");

    expect(del01?.prizeMxn).toBe(200);
    expect(del10?.prizeMxn).toBe(600);
    expect(del02?.prizeMxn).toBe(60);

    const individual = computeParticipantStandings(
      participants,
      DEFAULT_DELEGATIONS,
      awards
    );
    expect(individual).toHaveLength(2);
    expect(individual[0].prizeMxn).toBe(100);
    expect(individual[1].prizeMxn).toBe(100);
  });

  it("applies exact Abuelos tiebreakers for Clavados (creatividad) and Batalla de Baile (entretenimiento)", () => {
    const clavadosScores: JudgeScore[] = [
      {
        id: "j1",
        disciplineId: "clavados",
        delegationId: "del-01",
        judgeName: "Yaya",
        creatividad: 10,
        secondCriterion: 8,
        thirdCriterion: 6, // avg 8.0, creatividad 10
        createdAt: "2026-12-26T16:20:00Z",
      },
      {
        id: "j2",
        disciplineId: "clavados",
        delegationId: "del-02",
        judgeName: "Yaya",
        creatividad: 7,
        secondCriterion: 8,
        thirdCriterion: 9, // avg 8.0, creatividad 7
        createdAt: "2026-12-26T16:21:00Z",
      },
    ];

    const clavadosRank = computeJudgeRankings(
      "clavados",
      DEFAULT_DELEGATIONS,
      clavadosScores
    );
    expect(clavadosRank[0].delegation.id).toBe("del-01");
    expect(clavadosRank[0].rank).toBe(1);
    expect(clavadosRank[1].delegation.id).toBe("del-02");
    expect(clavadosRank[1].rank).toBe(2);

    const baileScores: JudgeScore[] = [
      {
        id: "b1",
        disciplineId: "batalla-de-baile",
        delegationId: "del-01",
        judgeName: "Abuelo",
        creatividad: 10,
        secondCriterion: 8,
        thirdCriterion: 6, // avg 8.0, entretenimiento 6
        createdAt: "2026-12-26T19:10:00Z",
      },
      {
        id: "b2",
        disciplineId: "batalla-de-baile",
        delegationId: "del-02",
        judgeName: "Abuelo",
        creatividad: 6,
        secondCriterion: 8,
        thirdCriterion: 10, // avg 8.0, entretenimiento 10
        createdAt: "2026-12-26T19:11:00Z",
      },
    ];

    const baileRank = computeJudgeRankings(
      "batalla-de-baile",
      DEFAULT_DELEGATIONS,
      baileScores
    );
    expect(baileRank[0].delegation.id).toBe("del-02");
    expect(baileRank[1].delegation.id).toBe("del-01");
  });

  it("generates an 11-team bracket (3 prelims + 5 byes) and propagates winners and bronze match", () => {
    const ids = DEFAULT_DELEGATIONS.map((d) => d.id);
    const matches = generateElevenTeamBracket("padel", ids, false);

    expect(matches).toHaveLength(11);
    expect(matches.filter((m) => m.round === "prelim")).toHaveLength(3);
    expect(matches.filter((m) => m.round === "quarter")).toHaveLength(4);
    expect(matches.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(matches.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(matches.filter((m) => m.round === "final")).toHaveLength(1);
    expect(matches[0].court).toBe("Cancha 1");
    expect(matches[1].court).toBe("Cancha 2");

    // Set prelim winners
    matches[0].winnerId = matches[0].delegationAId; // del-01
    matches[1].winnerId = matches[1].delegationAId; // del-03
    matches[2].winnerId = matches[2].delegationAId; // del-05
    let next = propagateBracketWinners(matches);

    // Check quarters received prelim winners
    expect(next[3].delegationBId).toBe("del-01");
    expect(next[4].delegationBId).toBe("del-03");
    expect(next[5].delegationBId).toBe("del-05");

    // Set quarter winners
    next[3].winnerId = next[3].delegationAId; // del-07
    next[4].winnerId = next[4].delegationAId; // del-08
    next[5].winnerId = next[5].delegationAId; // del-09
    next[6].winnerId = next[6].delegationAId; // del-10
    next = propagateBracketWinners(next);

    // Semis populated
    expect(next[7].delegationAId).toBe("del-07");
    expect(next[7].delegationBId).toBe("del-08");
    expect(next[8].delegationAId).toBe("del-09");
    expect(next[8].delegationBId).toBe("del-10");

    // Set semi winners
    next[7].winnerId = "del-07"; // loser: del-08
    next[8].winnerId = "del-09"; // loser: del-10
    next = propagateBracketWinners(next);

    // Bronze match gets losers, Final gets winners
    expect(next[9].delegationAId).toBe("del-08");
    expect(next[9].delegationBId).toBe("del-10");
    expect(next[10].delegationAId).toBe("del-07");
    expect(next[10].delegationBId).toBe("del-09");
  });

  it("clears stale downstream winners when an upstream bracket result is corrected", () => {
    const ids = DEFAULT_DELEGATIONS.map((d) => d.id);
    let matches = generateElevenTeamBracket("futbol", ids, false);

    // P1: del-01 beats del-02 -> Q1 gets del-01 (vs del-07)
    matches[0].winnerId = "del-01";
    matches = propagateBracketWinners(matches);
    expect(matches[3].delegationBId).toBe("del-01");

    // Q1: del-01 beats del-07 -> S1 gets del-01
    matches[3].winnerId = "del-01";
    matches = propagateBracketWinners(matches);
    expect(matches[7].delegationAId).toBe("del-01");

    // Now correct P1 so del-02 won instead of del-01
    matches[0].winnerId = "del-02";
    matches = propagateBracketWinners(matches);

    // Q1 should now have del-02, its stale winnerId ("del-01") MUST be cleared, and S1 cleared
    expect(matches[3].delegationBId).toBe("del-02");
    expect(matches[3].winnerId).toBeNull();
    expect(matches[7].delegationAId).toBeNull();
  });

  it("supports universal 8-team, 6-team, and 4-team knockout brackets with bronze and stale-winner clearing", () => {
    // 8 teams: 0 prelims, 4 quarters, 2 semis, 1 bronze, 1 final (8 matches total)
    const eightIds = DEFAULT_DELEGATIONS.slice(0, 8).map((d) => d.id);
    let eight = generateKnockoutBracket("futbol", eightIds, false);
    expect(eight).toHaveLength(8);
    expect(eight.filter((m) => m.round === "prelim")).toHaveLength(0);
    expect(eight.filter((m) => m.round === "quarter")).toHaveLength(4);
    expect(eight.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(eight.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(eight.filter((m) => m.round === "final")).toHaveLength(1);

    // Advance Q1 & Q2 -> S1, Q3 & Q4 -> S2
    eight[0].winnerId = eight[0].delegationAId;
    eight[1].winnerId = eight[1].delegationAId;
    eight[2].winnerId = eight[2].delegationAId;
    eight[3].winnerId = eight[3].delegationAId;
    eight = propagateBracketWinners(eight);

    const s1 = eight[4];
    const s2 = eight[5];
    expect(s1.delegationAId).toBe(eight[0].winnerId);
    expect(s1.delegationBId).toBe(eight[1].winnerId);
    s1.winnerId = s1.delegationAId;
    s2.winnerId = s2.delegationBId;
    eight = propagateBracketWinners(eight);

    const bronze = eight[6];
    const finalMatch = eight[7];
    expect(bronze.delegationAId).toBe(s1.delegationBId);
    expect(bronze.delegationBId).toBe(s2.delegationAId);
    expect(finalMatch.delegationAId).toBe(s1.winnerId);
    expect(finalMatch.delegationBId).toBe(s2.winnerId);

    // Flip Q1 winner -> S1 winner cleared -> Bronze & Final cleared
    eight[0].winnerId = eight[0].delegationBId;
    eight = propagateBracketWinners(eight);
    expect(eight[4].winnerId).toBeNull();
    expect(eight[6].delegationAId).toBeNull();
    expect(eight[7].delegationAId).toBeNull();

    // 6 teams: 2 prelims + 2 semis + 1 bronze + 1 final = 6 matches
    const sixIds = DEFAULT_DELEGATIONS.slice(0, 6).map((d) => d.id);
    const six = generateKnockoutBracket("dardos", sixIds, false);
    expect(six).toHaveLength(6);
    expect(six.filter((m) => m.round === "prelim")).toHaveLength(2);
    expect(six.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(six.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(six.filter((m) => m.round === "final")).toHaveLength(1);

    // 4 teams: 2 semis + 1 bronze + 1 final = 4 matches
    const fourIds = DEFAULT_DELEGATIONS.slice(0, 4).map((d) => d.id);
    const four = generateKnockoutBracket("ping-pong", fourIds, false);
    expect(four).toHaveLength(4);
    expect(four.filter((m) => m.round === "semi")).toHaveLength(2);
    expect(four.filter((m) => m.round === "bronze")).toHaveLength(1);
    expect(four.filter((m) => m.round === "final")).toHaveLength(1);
  });
});
