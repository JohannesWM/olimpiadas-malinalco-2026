import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { hashPassword, normalizeName } from "./auth";
import { createInitialDatabase } from "./seed-data";
import {
  computeDelegationStandings,
  computeParticipantStandings,
} from "./standings";
import type { OlympicsDatabase, PublicOlympicsState } from "./types";

const CURRENT_DB_VERSION = 2;
let writeQueue: Promise<unknown> = Promise.resolve();

function getDbFilePath(): string {
  if (process.env.OLYMPICS_DB_PATH) {
    return process.env.OLYMPICS_DB_PATH;
  }
  if (process.env.VERCEL === "1") {
    return path.join("/tmp", "olympics-db-v2.json");
  }
  return path.join(process.cwd(), "data", "olympics-db-v2.json");
}

function ensureDefaultAdmins(db: OlympicsDatabase): void {
  const defaults = [
    { id: "admin-johannes-w", name: "Johannes W" },
    { id: "admin-luis-a", name: "Luis A" },
  ];
  for (const def of defaults) {
    const norm = normalizeName(def.name);
    if (!db.admins.some((a) => a.normalizedName === norm)) {
      db.admins.push({
        id: def.id,
        name: def.name,
        normalizedName: norm,
        passwordHash: hashPassword("Administrator101!@#"),
        createdAt: new Date().toISOString(),
      });
    }
  }
}

function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function readFromSupabase(): Promise<OlympicsDatabase | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("olympics_state")
    .select("payload")
    .eq("id", "malinalco-2026")
    .maybeSingle();

  if (error) {
    console.error("Supabase read error, falling back:", error.message);
    return null;
  }

  const payload = data?.payload as OlympicsDatabase | undefined;
  if (!payload || payload.version !== CURRENT_DB_VERSION) {
    const initial = createInitialDatabase();
    await writeToSupabase(initial);
    return initial;
  }

  return payload;
}

async function writeToSupabase(db: OlympicsDatabase): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;

  const { error } = await supabase.from("olympics_state").upsert({
    id: "malinalco-2026",
    payload: db,
    updated_at: db.updatedAt,
  });

  if (error) {
    console.error("Supabase write error:", error.message);
    return false;
  }
  return true;
}

function readFromLocalFile(): OlympicsDatabase {
  const filePath = getDbFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(filePath)) {
    const initial = createInitialDatabase();
    writeToLocalFile(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as OlympicsDatabase;
    if (
      !parsed ||
      parsed.version !== CURRENT_DB_VERSION ||
      !Array.isArray(parsed.delegations) ||
      !Array.isArray(parsed.admins)
    ) {
      const initial = createInitialDatabase();
      writeToLocalFile(initial);
      return initial;
    }
    return parsed;
  } catch {
    const initial = createInitialDatabase();
    writeToLocalFile(initial);
    return initial;
  }
}

function writeToLocalFile(db: OlympicsDatabase): void {
  const filePath = getDbFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

export async function readDatabase(): Promise<OlympicsDatabase> {
  if (getSupabaseAdminClient()) {
    const remote = await readFromSupabase();
    if (remote) {
      ensureDefaultAdmins(remote);
      return remote;
    }
  }
  const local = readFromLocalFile();
  ensureDefaultAdmins(local);
  return local;
}

export async function mutateDatabase<T>(
  mutator: (db: OlympicsDatabase) => T | Promise<T>
): Promise<T> {
  const task = writeQueue.then(async () => {
    const db = await readDatabase();
    const result = await mutator(db);
    db.updatedAt = new Date().toISOString();

    if (getSupabaseAdminClient()) {
      const ok = await writeToSupabase(db);
      if (!ok) {
        writeToLocalFile(db);
      }
    } else {
      writeToLocalFile(db);
    }

    return result;
  });

  writeQueue = task.catch(() => undefined);
  return task;
}

export async function getPublicOlympicsState(): Promise<PublicOlympicsState> {
  const db = await readDatabase();
  const standings = computeDelegationStandings(
    db.delegations,
    db.participants,
    db.disciplines,
    db.medalAwards
  );
  const participantStandings = computeParticipantStandings(
    db.participants,
    db.delegations,
    db.medalAwards
  );

  const completedDisciplineIds = new Set(
    db.schedule
      .filter((s) => s.disciplineId && s.status === "completed")
      .map((s) => s.disciplineId as string)
  );
  for (const award of db.medalAwards) {
    if (award.medal === "gold") {
      completedDisciplineIds.add(award.disciplineId);
    }
  }

  const totalPointsAwarded = standings.reduce((sum, s) => sum + s.points, 0);
  const adultCount = db.participants.filter((p) => p.ageGroup === "adulto").length;
  const childCount = db.participants.filter((p) => p.ageGroup === "nino").length;

  return {
    updatedAt: db.updatedAt,
    liveHeadline: db.liveHeadline,
    delegations: db.delegations,
    participants: db.participants,
    disciplines: db.disciplines,
    schedule: db.schedule,
    medalAwards: db.medalAwards,
    brackets: db.brackets,
    judgeScores: db.judgeScores,
    announcements: db.announcements,
    standings,
    participantStandings,
    summary: {
      totalParticipants: db.participants.length,
      adultCount,
      childCount,
      totalDelegations: db.delegations.length,
      totalDisciplines: db.disciplines.length,
      completedDisciplines: completedDisciplineIds.size,
      totalMedalsAwarded: db.medalAwards.length,
      totalPointsAwarded,
    },
  };
}
