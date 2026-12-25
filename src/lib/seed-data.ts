import { hashPassword, normalizeName } from "./auth";
import {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_SCHEDULE,
  TEAM_ROSTERS,
} from "./constants";
import { generatePresetBracket } from "./standings";
import type { OlympicsDatabase, Participant } from "./types";

export {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTICIPANT_NAMES,
  DEFAULT_SCHEDULE,
  FOOTBALL_ALLIANCES,
  MEDAL_POINTS,
  PARTICIPATION_MODES,
  TEAM_ROSTERS,
} from "./constants";

export function createInitialDatabase(): OlympicsDatabase {
  const now = new Date().toISOString();

  const participants: Participant[] = [];
  let idx = 1;
  for (const [delegationId, names] of Object.entries(TEAM_ROSTERS)) {
    for (const name of names) {
      participants.push({
        id: `part-${String(idx).padStart(2, "0")}`,
        name,
        normalizedName: normalizeName(name),
        delegationId,
        ageGroup: "adulto",
        isCaptain: false,
        disciplineIds: [],
        createdAt: now,
      });
      idx++;
    }
  }

  const bracketDisciplineIds = [
    "piedra-papel-tijera",
    "lanzacostales",
    "futbol",
    "padel",
    "badminton",
  ];

  return {
    version: 2,
    updatedAt: now,
    liveHeadline:
      "Malinalco · 26 Dic 2026: 16 competencias, 8 equipos, 60 familiares. ¡Gana el equipo con mayor puntuación total! (Oro 100 · Plata 50 · Bronce 20 pts)",
    delegations: structuredClone(DEFAULT_DELEGATIONS),
    participants,
    admins: [
      {
        id: "admin-johannes-w",
        name: "Johannes W",
        normalizedName: normalizeName("Johannes W"),
        passwordHash: hashPassword("Administrator101!@#"),
        createdAt: now,
      },
      {
        id: "admin-luis-a",
        name: "Luis A",
        normalizedName: normalizeName("Luis A"),
        passwordHash: hashPassword("Administrator101!@#"),
        createdAt: now,
      },
    ],
    disciplines: structuredClone(DEFAULT_DISCIPLINES),
    schedule: structuredClone(DEFAULT_SCHEDULE),
    medalAwards: [],
    brackets: bracketDisciplineIds.map((disciplineId) => ({
      disciplineId,
      updatedAt: now,
      matches: generatePresetBracket(disciplineId),
    })),
    judgeScores: [],
    announcements: [
      {
        id: "ann-welcome",
        title: "Olimpiadas Familiares · Malinalco 26 Dic 2026",
        message:
          "16 competencias, 8 equipos y 60 familiares (10:00–19:30). Puntuación: Oro 100 pts, Plata 50 pts y Bronce 20 pts. Cada equipo nombra a su capitán.",
        priority: "highlight",
        createdAt: now,
        author: "Comité Organizador",
      },
    ],
  };
}
