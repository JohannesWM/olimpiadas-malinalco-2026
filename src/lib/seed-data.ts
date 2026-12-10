import { hashPassword, normalizeName } from "./auth";
import {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTICIPANT_NAMES,
  DEFAULT_SCHEDULE,
} from "./constants";
import type { OlympicsDatabase } from "./types";

export {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTICIPANT_NAMES,
  DEFAULT_SCHEDULE,
  DRAFT_RULES,
  ORGANIZATION_CHECKLIST,
  PRIZE_MXN,
} from "./constants";

export function createInitialDatabase(): OlympicsDatabase {
  const now = new Date().toISOString();
  return {
    version: 1,
    updatedAt: now,
    liveHeadline:
      "¡Bienvenidos a las I Olimpiadas Familiares Malinalco 2026! Regístrate con tu nombre para sumarte a tu delegación.",
    delegations: structuredClone(DEFAULT_DELEGATIONS),
    participants: DEFAULT_PARTICIPANT_NAMES.map((name, index) => ({
      id: `part-${String(index + 1).padStart(2, "0")}`,
      name,
      normalizedName: normalizeName(name),
      delegationId: null,
      ageGroup: "adulto",
      isCaptain: false,
      disciplineIds: [],
      createdAt: now,
    })),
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
    brackets: [],
    judgeScores: [],
    announcements: [
      {
        id: "ann-welcome",
        title: "I Olimpiadas Familiares · Malinalco 2026",
        message:
          "57 familiares, 11 delegaciones y 16 disciplinas en Camper Club. Viernes 25 a las 18:00 iniciamos con El Draft Olímpico. ¡Que gane la familia!",
        priority: "highlight",
        createdAt: now,
        author: "Comité Organizador",
      },
    ],
  };
}
