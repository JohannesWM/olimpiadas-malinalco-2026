import crypto from "crypto";
import fs from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";
import { createClient } from "@supabase/supabase-js";
import { del, get, list, put } from "@vercel/blob";
import { hashPassword, normalizeName } from "./auth";
import { createInitialDatabase } from "./seed-data";
import {
  computeDelegationStandings,
  computeParticipantStandings,
} from "./standings";
import type {
  OlympicsDatabase,
  PublicOlympicsState,
  SnapshotSummary,
  StorageDiagnostics,
} from "./types";

const CURRENT_DB_VERSION = 2;
const STATE_ROW_ID = "malinalco-2026";
const BLOB_STATE_KEY = "state/olympics-db-v2.json";
const BLOB_SNAPSHOT_PREFIX = "snapshots/";
const MAX_NEON_SNAPSHOTS = 80;
const MAX_BLOB_SNAPSHOTS = 40;
const MAX_LOCAL_SNAPSHOTS = 40;

let writeQueue: Promise<unknown> = Promise.resolve();
let neonSchemaReady: Promise<void> | null = null;
let lastMirrorError: string | null = null;

interface StoredSnapshot {
  id: string;
  label: string;
  createdAt: string;
  payload: OlympicsDatabase;
}

function isTestIsolated(): boolean {
  return Boolean(process.env.OLYMPICS_DB_PATH);
}

function getDbFilePath(): string {
  if (process.env.OLYMPICS_DB_PATH) {
    return process.env.OLYMPICS_DB_PATH;
  }
  if (process.env.VERCEL === "1") {
    return path.join("/tmp", "olympics-db-v2.json");
  }
  return path.join(process.cwd(), "data", "olympics-db-v2.json");
}

function getLocalSnapshotsDir(): string {
  return path.join(path.dirname(getDbFilePath()), "snapshots");
}

function getNeonDatabaseUrl(): string | null {
  if (isTestIsolated()) return null;
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    null
  );
}

function getNeonSql() {
  const url = getNeonDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

function hasBlobStorage(): boolean {
  if (isTestIsolated()) return false;
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getSupabaseAdminClient() {
  if (isTestIsolated()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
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

function isValidDatabaseShape(candidate: unknown): candidate is OlympicsDatabase {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<OlympicsDatabase>;
  return (
    obj.version === CURRENT_DB_VERSION &&
    Array.isArray(obj.delegations) &&
    obj.delegations.length > 0 &&
    Array.isArray(obj.disciplines) &&
    obj.disciplines.length > 0 &&
    Array.isArray(obj.admins) &&
    Array.isArray(obj.participants) &&
    Array.isArray(obj.schedule) &&
    Array.isArray(obj.medalAwards) &&
    Array.isArray(obj.brackets) &&
    Array.isArray(obj.judgeScores) &&
    Array.isArray(obj.announcements)
  );
}

function makeSnapshotId(): string {
  const stamp = Date.now();
  const suffix = crypto.randomBytes(3).toString("hex");
  return `snap-${stamp}-${suffix}`;
}

function toSnapshotSummary(
  id: string,
  label: string,
  createdAt: string,
  source: SnapshotSummary["source"],
  db: OlympicsDatabase
): SnapshotSummary {
  return {
    id,
    label,
    createdAt,
    source,
    medals: db.medalAwards.length,
    brackets: db.brackets.length,
    judgeScores: db.judgeScores.length,
    participants: db.participants.length,
  };
}

// =============================================================================
// 1. Local Atomic File Cache + Local Rolling Snapshots
// =============================================================================

function writeToLocalFile(db: OlympicsDatabase): void {
  try {
    const filePath = getDbFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${crypto
      .randomBytes(2)
      .toString("hex")}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.error("Local file cache write error:", err);
  }
}

function readFromLocalFile(seedIfMissing: boolean): OlympicsDatabase | null {
  const filePath = getDbFilePath();
  if (!fs.existsSync(filePath)) {
    if (!seedIfMissing) return null;
    const initial = createInitialDatabase();
    writeToLocalFile(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidDatabaseShape(parsed)) {
      if (!seedIfMissing) return null;
      const initial = createInitialDatabase();
      writeToLocalFile(initial);
      return initial;
    }
    return parsed;
  } catch {
    if (!seedIfMissing) return null;
    const initial = createInitialDatabase();
    writeToLocalFile(initial);
    return initial;
  }
}

function writeLocalSnapshot(label: string, db: OlympicsDatabase): SnapshotSummary | null {
  try {
    const dir = getLocalSnapshotsDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const id = makeSnapshotId();
    const createdAt = new Date().toISOString();
    const record: StoredSnapshot = { id, label, createdAt, payload: db };
    fs.writeFileSync(
      path.join(dir, `${id}.json`),
      JSON.stringify(record),
      "utf8"
    );

    // Prune older snapshots beyond MAX_LOCAL_SNAPSHOTS
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .reverse();
    for (const oldFile of files.slice(MAX_LOCAL_SNAPSHOTS)) {
      try {
        fs.unlinkSync(path.join(dir, oldFile));
      } catch {
        // Ignore prune error
      }
    }

    return toSnapshotSummary(id, label, createdAt, "local", db);
  } catch (err) {
    console.error("Local snapshot write error:", err);
    return null;
  }
}

function listLocalSnapshots(): SnapshotSummary[] {
  try {
    const dir = getLocalSnapshotsDir();
    if (!fs.existsSync(dir)) return [];
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .reverse()
      .slice(0, MAX_LOCAL_SNAPSHOTS);

    const summaries: SnapshotSummary[] = [];
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, file), "utf8");
        const parsed = JSON.parse(raw) as StoredSnapshot;
        if (parsed?.id && parsed?.payload) {
          summaries.push(
            toSnapshotSummary(
              parsed.id,
              parsed.label || "Respaldo local",
              parsed.createdAt || parsed.payload.updatedAt,
              "local",
              parsed.payload
            )
          );
        }
      } catch {
        // Skip unreadable snapshot
      }
    }
    return summaries;
  } catch {
    return [];
  }
}

function readLocalSnapshot(id: string): StoredSnapshot | null {
  try {
    const safeId = path.basename(id);
    const fullPath = path.join(getLocalSnapshotsDir(), `${safeId}.json`);
    if (!fs.existsSync(fullPath)) return null;
    const raw = fs.readFileSync(fullPath, "utf8");
    const parsed = JSON.parse(raw) as StoredSnapshot;
    if (!parsed?.payload || !isValidDatabaseShape(parsed.payload)) return null;
    return parsed;
  } catch {
    return null;
  }
}

// =============================================================================
// 2. Neon Postgres Primary ACID Database + Point-in-Time Snapshot Table
// =============================================================================

async function ensureNeonTables(): Promise<void> {
  const sql = getNeonSql();
  if (!sql) return;

  if (!neonSchemaReady) {
    neonSchemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS olympics_state (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS olympics_snapshots (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          payload JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_olympics_snapshots_created_at
        ON olympics_snapshots (created_at DESC)
      `;
    })().catch((err) => {
      neonSchemaReady = null;
      throw err;
    });
  }

  await neonSchemaReady;
}

async function readFromNeon(): Promise<
  | { status: "ok"; db: OlympicsDatabase }
  | { status: "empty" }
  | { status: "error"; message: string }
> {
  const sql = getNeonSql();
  if (!sql) return { status: "error", message: "Neon no configurado" };

  try {
    await ensureNeonTables();
    const rows = (await sql`
      SELECT payload
      FROM olympics_state
      WHERE id = ${STATE_ROW_ID}
      LIMIT 1
    `) as Array<{ payload: unknown }>;

    if (!rows || rows.length === 0) {
      return { status: "empty" };
    }

    const payload = rows[0].payload;
    if (!isValidDatabaseShape(payload)) {
      return { status: "empty" };
    }

    return { status: "ok", db: payload };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Neon read error, failing over:", message);
    return { status: "error", message };
  }
}

async function writeToNeon(db: OlympicsDatabase): Promise<boolean> {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await ensureNeonTables();
    const json = JSON.stringify(db);
    await sql`
      INSERT INTO olympics_state (id, payload, updated_at)
      VALUES (${STATE_ROW_ID}, ${json}::jsonb, ${db.updatedAt}::timestamptz)
      ON CONFLICT (id)
      DO UPDATE SET
        payload = EXCLUDED.payload,
        updated_at = EXCLUDED.updated_at
    `;
    return true;
  } catch (err) {
    console.error("Neon write error:", err);
    return false;
  }
}

async function writeNeonSnapshot(
  label: string,
  db: OlympicsDatabase
): Promise<SnapshotSummary | null> {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    await ensureNeonTables();
    const id = makeSnapshotId();
    const createdAt = new Date().toISOString();
    const json = JSON.stringify(db);
    await sql`
      INSERT INTO olympics_snapshots (id, label, payload, created_at)
      VALUES (${id}, ${label}, ${json}::jsonb, ${createdAt}::timestamptz)
    `;
    // Keep only the newest MAX_NEON_SNAPSHOTS rows
    await sql`
      DELETE FROM olympics_snapshots
      WHERE id NOT IN (
        SELECT id FROM olympics_snapshots
        ORDER BY created_at DESC
        LIMIT ${MAX_NEON_SNAPSHOTS}
      )
    `;
    return toSnapshotSummary(id, label, createdAt, "neon", db);
  } catch (err) {
    console.error("Neon snapshot write error:", err);
    return null;
  }
}

async function listNeonSnapshots(): Promise<SnapshotSummary[] | null> {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    await ensureNeonTables();
    const rows = (await sql`
      SELECT
        id,
        label,
        created_at,
        COALESCE(jsonb_array_length(payload->'medalAwards'), 0) AS medals,
        COALESCE(jsonb_array_length(payload->'brackets'), 0) AS brackets,
        COALESCE(jsonb_array_length(payload->'judgeScores'), 0) AS judge_scores,
        COALESCE(jsonb_array_length(payload->'participants'), 0) AS participants
      FROM olympics_snapshots
      ORDER BY created_at DESC
      LIMIT ${MAX_NEON_SNAPSHOTS}
    `) as Array<{
      id: string;
      label: string;
      created_at: string | Date;
      medals: number;
      brackets: number;
      judge_scores: number;
      participants: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      label: r.label,
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : String(r.created_at),
      source: "neon" as const,
      medals: Number(r.medals) || 0,
      brackets: Number(r.brackets) || 0,
      judgeScores: Number(r.judge_scores) || 0,
      participants: Number(r.participants) || 0,
    }));
  } catch (err) {
    console.error("Neon listSnapshots error:", err);
    return null;
  }
}

async function readNeonSnapshot(id: string): Promise<StoredSnapshot | null> {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    await ensureNeonTables();
    const rows = (await sql`
      SELECT id, label, created_at, payload
      FROM olympics_snapshots
      WHERE id = ${id}
      LIMIT 1
    `) as Array<{
      id: string;
      label: string;
      created_at: string | Date;
      payload: unknown;
    }>;

    if (!rows || rows.length === 0) return null;
    const row = rows[0];
    if (!isValidDatabaseShape(row.payload)) return null;
    return {
      id: row.id,
      label: row.label,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
      payload: row.payload,
    };
  } catch (err) {
    console.error("Neon readSnapshot error:", err);
    return null;
  }
}

// =============================================================================
// 3. Vercel Blob (Private Store) Durable Mirror / Backup Store
// =============================================================================

async function readFromBlob(): Promise<
  | { status: "ok"; db: OlympicsDatabase }
  | { status: "empty" }
  | { status: "error"; message: string }
> {
  if (!hasBlobStorage()) return { status: "error", message: "Blob no configurado" };

  try {
    const res = await get(BLOB_STATE_KEY, {
      access: "private",
      useCache: false,
    });
    if (!res || res.statusCode !== 200 || !res.stream) {
      return { status: "empty" };
    }
    const text = await new Response(res.stream).text();
    const parsed = JSON.parse(text) as unknown;
    if (!isValidDatabaseShape(parsed)) {
      return { status: "empty" };
    }
    return { status: "ok", db: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Treat explicit not-found errors as empty rather than hard failure
    if (/not\s*found|404/i.test(message)) {
      return { status: "empty" };
    }
    console.error("Vercel Blob read error, failing over:", message);
    return { status: "error", message };
  }
}

async function writeToBlob(db: OlympicsDatabase): Promise<boolean> {
  if (!hasBlobStorage()) return false;

  try {
    await put(BLOB_STATE_KEY, JSON.stringify(db), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    lastMirrorError = null;
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    lastMirrorError = message;
    console.error("Vercel Blob write error:", message);
    return false;
  }
}

async function writeBlobSnapshot(
  label: string,
  db: OlympicsDatabase
): Promise<SnapshotSummary | null> {
  if (!hasBlobStorage()) return null;

  try {
    const id = makeSnapshotId();
    const createdAt = new Date().toISOString();
    const record: StoredSnapshot = { id, label, createdAt, payload: db };
    await put(`${BLOB_SNAPSHOT_PREFIX}${id}.json`, JSON.stringify(record), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });

    // Prune older snapshot blobs beyond MAX_BLOB_SNAPSHOTS
    const listed = await list({ prefix: BLOB_SNAPSHOT_PREFIX, limit: 100 });
    const sorted = [...listed.blobs].sort((a, b) =>
      b.pathname.localeCompare(a.pathname)
    );
    const staleUrls = sorted.slice(MAX_BLOB_SNAPSHOTS).map((b) => b.url);
    if (staleUrls.length > 0) {
      await del(staleUrls);
    }

    return toSnapshotSummary(id, label, createdAt, "blob", db);
  } catch (err) {
    console.error("Vercel Blob snapshot write error:", err);
    return null;
  }
}

async function listBlobSnapshots(): Promise<SnapshotSummary[] | null> {
  if (!hasBlobStorage()) return null;

  try {
    const listed = await list({ prefix: BLOB_SNAPSHOT_PREFIX, limit: 100 });
    const sorted = [...listed.blobs]
      .sort((a, b) => b.pathname.localeCompare(a.pathname))
      .slice(0, MAX_BLOB_SNAPSHOTS);

    const summaries = await Promise.all(
      sorted.map(async (blob): Promise<SnapshotSummary | null> => {
        try {
          const res = await get(blob.pathname, {
            access: "private",
            useCache: false,
          });
          if (!res || res.statusCode !== 200 || !res.stream) return null;
          const record = JSON.parse(
            await new Response(res.stream).text()
          ) as StoredSnapshot;
          if (!record?.id || !record?.payload) return null;
          return toSnapshotSummary(
            record.id,
            record.label || "Respaldo Blob",
            record.createdAt || blob.uploadedAt.toISOString(),
            "blob",
            record.payload
          );
        } catch {
          return null;
        }
      })
    );

    return summaries.filter((s): s is SnapshotSummary => s !== null);
  } catch (err) {
    console.error("Vercel Blob listSnapshots error:", err);
    return null;
  }
}

async function readBlobSnapshot(id: string): Promise<StoredSnapshot | null> {
  if (!hasBlobStorage()) return null;

  try {
    const safeId = path.basename(id);
    const res = await get(`${BLOB_SNAPSHOT_PREFIX}${safeId}.json`, {
      access: "private",
      useCache: false,
    });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const parsed = JSON.parse(
      await new Response(res.stream).text()
    ) as StoredSnapshot;
    if (!parsed?.payload || !isValidDatabaseShape(parsed.payload)) return null;
    return parsed;
  } catch {
    return null;
  }
}

// =============================================================================
// 4. Optional Supabase Fallback (Legacy Env Support)
// =============================================================================

async function readFromSupabase(): Promise<OlympicsDatabase | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("olympics_state")
    .select("payload")
    .eq("id", STATE_ROW_ID)
    .maybeSingle();

  if (error) {
    console.error("Supabase read error, falling back:", error.message);
    return null;
  }

  const payload = data?.payload as unknown;
  if (!isValidDatabaseShape(payload)) {
    return null;
  }

  return payload;
}

async function writeToSupabase(db: OlympicsDatabase): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;

  const { error } = await supabase.from("olympics_state").upsert({
    id: STATE_ROW_ID,
    payload: db,
    updated_at: db.updatedAt,
  });

  if (error) {
    console.error("Supabase write error:", error.message);
    return false;
  }
  return true;
}

// =============================================================================
// Unified Persist Helper
// =============================================================================

async function persistToAllBackends(
  db: OlympicsDatabase,
  snapshotLabel: string | null,
  options?: { forceBlobSnapshot?: boolean }
): Promise<SnapshotSummary | null> {
  const neonActive = Boolean(getNeonDatabaseUrl());
  const blobActive = hasBlobStorage();
  const supabaseActive = Boolean(getSupabaseAdminClient());

  let createdSnapshot: SnapshotSummary | null = null;
  let primarySucceeded = false;

  // 1. Primary: Neon Postgres
  if (neonActive) {
    const ok = await writeToNeon(db);
    if (ok) {
      primarySucceeded = true;
      if (snapshotLabel) {
        createdSnapshot = await writeNeonSnapshot(snapshotLabel, db);
      }
    }
  }

  // 2. Durable Mirror / Secondary Primary: Vercel Blob (Private)
  if (blobActive) {
    if (neonActive) {
      // Mirror without failing a successful Postgres write
      const ok = await writeToBlob(db);
      if (ok && options?.forceBlobSnapshot && snapshotLabel) {
        await writeBlobSnapshot(snapshotLabel, db);
      }
      if (!primarySucceeded && ok) {
        primarySucceeded = true;
        if (snapshotLabel && !createdSnapshot) {
          createdSnapshot = await writeBlobSnapshot(snapshotLabel, db);
        }
      }
    } else {
      const ok = await writeToBlob(db);
      if (ok) {
        primarySucceeded = true;
        if (snapshotLabel) {
          createdSnapshot = await writeBlobSnapshot(snapshotLabel, db);
        }
      }
    }
  }

  // 3. Optional Supabase
  if (supabaseActive) {
    const ok = await writeToSupabase(db);
    if (ok && !primarySucceeded) primarySucceeded = true;
  }

  // 4. Local atomic cache (always updated) + local rolling snapshot when local-only
  writeToLocalFile(db);
  if (!neonActive && !blobActive && !supabaseActive && snapshotLabel) {
    createdSnapshot = writeLocalSnapshot(snapshotLabel, db);
  }

  if (neonActive || blobActive || supabaseActive) {
    if (!primarySucceeded) {
      console.error("WARNING: All cloud backends failed; wrote local cache only.");
    }
  }

  return createdSnapshot;
}

// =============================================================================
// Public Store API
// =============================================================================

export async function readDatabase(): Promise<OlympicsDatabase> {
  const neonActive = Boolean(getNeonDatabaseUrl());
  const blobActive = hasBlobStorage();
  const supabaseActive = Boolean(getSupabaseAdminClient());

  // 1. Try Neon Postgres first
  if (neonActive) {
    const neonResult = await readFromNeon();
    if (neonResult.status === "ok") {
      ensureDefaultAdmins(neonResult.db);
      writeToLocalFile(neonResult.db);
      return neonResult.db;
    }

    if (neonResult.status === "empty") {
      // Check Vercel Blob before seeding so we never clobber an existing cloud backup
      if (blobActive) {
        const blobResult = await readFromBlob();
        if (blobResult.status === "ok") {
          ensureDefaultAdmins(blobResult.db);
          await writeToNeon(blobResult.db);
          writeToLocalFile(blobResult.db);
          return blobResult.db;
        }
      }

      const initial = createInitialDatabase();
      ensureDefaultAdmins(initial);
      await persistToAllBackends(initial, "Estado inicial (Malinalco 2026)");
      return initial;
    }
    // On transient Neon error, fall through to Blob -> Supabase -> local without overwriting!
  }

  // 2. Try Supabase if configured
  if (supabaseActive) {
    const remote = await readFromSupabase();
    if (remote) {
      ensureDefaultAdmins(remote);
      writeToLocalFile(remote);
      return remote;
    }
  }

  // 3. Try Vercel Blob (Private)
  if (blobActive) {
    const blobResult = await readFromBlob();
    if (blobResult.status === "ok") {
      ensureDefaultAdmins(blobResult.db);
      writeToLocalFile(blobResult.db);
      return blobResult.db;
    }
    if (blobResult.status === "empty" && !neonActive) {
      const initial = createInitialDatabase();
      ensureDefaultAdmins(initial);
      await writeToBlob(initial);
      await writeBlobSnapshot("Estado inicial (Malinalco 2026)", initial);
      writeToLocalFile(initial);
      return initial;
    }
  }

  // 4. Local file cache (or primary local DB during dev/tests)
  const local = readFromLocalFile(!neonActive && !blobActive && !supabaseActive);
  if (local) {
    ensureDefaultAdmins(local);
    return local;
  }

  // Last-resort in-memory seed if all cloud reads transiently errored and local cache is empty
  const fallback = createInitialDatabase();
  ensureDefaultAdmins(fallback);
  return fallback;
}

export async function mutateDatabase<T>(
  mutator: (db: OlympicsDatabase) => T | Promise<T>,
  snapshotLabel: string = "Actualización"
): Promise<T> {
  const task = writeQueue.then(async () => {
    const db = await readDatabase();
    const result = await mutator(db);
    db.updatedAt = new Date().toISOString();
    await persistToAllBackends(db, snapshotLabel);
    return result;
  });

  writeQueue = task.catch(() => undefined);
  return task;
}

export async function getStorageDiagnostics(): Promise<StorageDiagnostics> {
  const neonActive = Boolean(getNeonDatabaseUrl());
  const blobActive = hasBlobStorage();
  const supabaseActive = Boolean(getSupabaseAdminClient());

  const [db, snapshots] = await Promise.all([readDatabase(), listSnapshots()]);

  let mode: StorageDiagnostics["mode"];
  let isDurable = false;
  let primary: string;
  let mirror: string | null = null;

  if (neonActive && blobActive) {
    mode = "neon+blob";
    isDurable = true;
    primary = "Neon Postgres (malinalco-2026-db)";
    mirror = "Vercel Blob privado (espejo)";
  } else if (neonActive) {
    mode = "neon";
    isDurable = true;
    primary = "Neon Postgres (malinalco-2026-db)";
    mirror = null;
  } else if (blobActive) {
    mode = "blob";
    isDurable = true;
    primary = "Vercel Blob privado";
    mirror = null;
  } else if (supabaseActive) {
    mode = "supabase";
    isDurable = true;
    primary = "Supabase Postgres";
    mirror = null;
  } else if (process.env.VERCEL === "1") {
    mode = "ephemeral-tmp";
    isDurable = false;
    primary = "Temporal (/tmp)";
    mirror = null;
  } else {
    mode = "local-file";
    isDurable = true;
    primary = "Archivo local (data/)";
    mirror = "Snapshots locales";
  }

  return {
    mode,
    isDurable,
    primary,
    mirror,
    lastSavedAt: db.updatedAt,
    snapshotCount: snapshots.length,
    lastMirrorError,
  };
}

export async function listSnapshots(): Promise<SnapshotSummary[]> {
  if (getNeonDatabaseUrl()) {
    const neonList = await listNeonSnapshots();
    if (neonList) return neonList;
  }
  if (hasBlobStorage()) {
    const blobList = await listBlobSnapshots();
    if (blobList) return blobList;
  }
  return listLocalSnapshots();
}

export async function createManualSnapshot(
  label: string = "Respaldo manual"
): Promise<SnapshotSummary> {
  const cleanLabel = label.trim().slice(0, 80) || "Respaldo manual";
  const db = await readDatabase();

  let snap: SnapshotSummary | null = null;
  if (getNeonDatabaseUrl()) {
    snap = await writeNeonSnapshot(cleanLabel, db);
  }
  if (hasBlobStorage()) {
    const blobSnap = await writeBlobSnapshot(cleanLabel, db);
    if (!snap) snap = blobSnap;
  }
  if (!snap) {
    snap = writeLocalSnapshot(cleanLabel, db);
  }

  return (
    snap ??
    toSnapshotSummary(makeSnapshotId(), cleanLabel, new Date().toISOString(), "local", db)
  );
}

export async function restoreFromSnapshotId(
  snapshotId: string
): Promise<OlympicsDatabase | null> {
  const task = writeQueue.then(async () => {
    let found: StoredSnapshot | null = null;
    if (getNeonDatabaseUrl()) {
      found = await readNeonSnapshot(snapshotId);
    }
    if (!found && hasBlobStorage()) {
      found = await readBlobSnapshot(snapshotId);
    }
    if (!found) {
      found = readLocalSnapshot(snapshotId);
    }
    if (!found) return null;

    const current = await readDatabase();
    // Always protect current state with an automatic rollback snapshot first
    await persistToAllBackends(
      current,
      "Auto-respaldo antes de restaurar",
      { forceBlobSnapshot: true }
    );

    const restored: OlympicsDatabase = {
      ...found.payload,
      version: CURRENT_DB_VERSION,
      updatedAt: new Date().toISOString(),
      admins: current.admins,
    };
    ensureDefaultAdmins(restored);

    await persistToAllBackends(
      restored,
      `Restaurado: ${found.label}`.slice(0, 80),
      { forceBlobSnapshot: true }
    );
    return restored;
  });

  writeQueue = task.catch(() => undefined);
  return task;
}

export async function restoreFromJsonPayload(
  raw: unknown
): Promise<{ db?: OlympicsDatabase; error?: string }> {
  if (!raw || typeof raw !== "object") {
    return { error: "El archivo no contiene un objeto JSON válido." };
  }

  const candidate = raw as Record<string, unknown>;
  const requiredArrays = [
    "delegations",
    "disciplines",
    "schedule",
    "participants",
    "medalAwards",
    "brackets",
    "judgeScores",
    "announcements",
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(candidate[key])) {
      return {
        error: `El respaldo no tiene la lista requerida "${key}".`,
      };
    }
  }

  if ((candidate.delegations as unknown[]).length === 0) {
    return { error: "El respaldo debe incluir al menos un equipo." };
  }
  if ((candidate.disciplines as unknown[]).length === 0) {
    return { error: "El respaldo debe incluir al menos una disciplina." };
  }

  const task = writeQueue.then(async () => {
    const current = await readDatabase();
    await persistToAllBackends(
      current,
      "Auto-respaldo antes de importar JSON",
      { forceBlobSnapshot: true }
    );

    const restored: OlympicsDatabase = {
      version: CURRENT_DB_VERSION,
      updatedAt: new Date().toISOString(),
      liveHeadline:
        typeof candidate.liveHeadline === "string"
          ? candidate.liveHeadline
          : current.liveHeadline,
      delegations: candidate.delegations as OlympicsDatabase["delegations"],
      participants: candidate.participants as OlympicsDatabase["participants"],
      // Always preserve active admin accounts so importing a public export cannot lock admins out
      admins: current.admins,
      disciplines: candidate.disciplines as OlympicsDatabase["disciplines"],
      schedule: candidate.schedule as OlympicsDatabase["schedule"],
      medalAwards: candidate.medalAwards as OlympicsDatabase["medalAwards"],
      brackets: candidate.brackets as OlympicsDatabase["brackets"],
      judgeScores: candidate.judgeScores as OlympicsDatabase["judgeScores"],
      announcements: candidate.announcements as OlympicsDatabase["announcements"],
    };
    ensureDefaultAdmins(restored);

    await persistToAllBackends(restored, "Importado desde archivo JSON", {
      forceBlobSnapshot: true,
    });
    return { db: restored };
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
