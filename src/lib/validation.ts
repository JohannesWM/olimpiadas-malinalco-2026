import { z } from "zod";

export const participantAuthSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60, "El nombre es demasiado largo."),
  delegationId: z.string().nullable().optional(),
  ageGroup: z.enum(["adulto", "nino"]).optional(),
});

export const adminLoginSchema = z.object({
  name: z.string().trim().min(1, "Ingresa tu nombre de administrador."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const createAdminSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128),
});

export const updateParticipantSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  delegationId: z.string().nullable().optional(),
  ageGroup: z.enum(["adulto", "nino"]).optional(),
  isCaptain: z.boolean().optional(),
  disciplineIds: z.array(z.string()).optional(),
});

export const createParticipantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60, "El nombre es demasiado largo."),
  delegationId: z.string().nullable().optional(),
  ageGroup: z.enum(["adulto", "nino"]).optional().default("adulto"),
});

export const awardMedalSchema = z.object({
  disciplineId: z.string().min(1),
  delegationId: z.string().min(1),
  medal: z.enum(["gold", "silver", "bronze"]),
  participantIds: z.array(z.string()).optional().default([]),
  participantNames: z.array(z.string()).optional().default([]),
  scoreLabel: z.string().trim().max(80).optional(),
});

export const updateScheduleSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["upcoming", "live", "completed", "delayed"]).optional(),
  time: z.string().trim().min(3).max(24).optional(),
  location: z.string().trim().max(80).optional(),
  liveNote: z.string().trim().max(160).optional(),
  liveHeadline: z.string().trim().max(200).optional(),
});

export const updateDelegationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(60).optional(),
  shortName: z.string().trim().min(2).max(5).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color hexadecimal inválido.")
    .optional(),
  paliacateName: z.string().trim().min(2).max(40).optional(),
  flagEmoji: z.string().trim().min(1).max(8).optional(),
  captainName: z.string().trim().min(2).max(60).optional(),
  capacity: z.number().int().min(1).max(20).optional(),
  motto: z.string().trim().max(100).optional(),
});

export const createDelegationSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido (mín. 2 caracteres).").max(60),
  shortName: z.string().trim().min(2).max(5),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color hexadecimal inválido."),
  paliacateName: z.string().trim().min(2).max(40),
  flagEmoji: z.string().trim().min(1).max(8),
  captainName: z.string().trim().min(2).max(60).optional().default("Por nombrar"),
  capacity: z.number().int().min(1).max(20).optional().default(7),
  motto: z.string().trim().max(100).optional(),
});

export const generateBracketSchema = z.object({
  disciplineId: z.string().min(1),
  shuffle: z.boolean().optional().default(true),
  useOfficialPreset: z.boolean().optional().default(false),
  delegationIds: z.array(z.string().min(1)).min(2).max(16).optional(),
});

export const updateBracketMatchSchema = z.object({
  disciplineId: z.string().min(1),
  matchId: z.string().min(1),
  delegationAId: z.string().nullable().optional(),
  delegationBId: z.string().nullable().optional(),
  scoreA: z.string().max(20).optional(),
  scoreB: z.string().max(20).optional(),
  winnerId: z.string().nullable().optional(),
  court: z.string().max(30).optional(),
});

export const createJudgeScoreSchema = z.object({
  disciplineId: z.literal("dance-battle"),
  delegationId: z.string().min(1),
  judgeName: z.string().trim().min(2).max(60),
  ritmo: z.number().min(1).max(10),
  creatividad: z.number().min(1).max(10),
  tecnica: z.number().min(1).max(10),
  espectaculo: z.number().min(1).max(10),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(100),
  message: z.string().trim().min(2).max(500),
  priority: z.enum(["info", "highlight", "urgent"]).default("info"),
});
