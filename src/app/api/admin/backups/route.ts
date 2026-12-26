import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import {
  createManualSnapshot,
  getStorageDiagnostics,
  listSnapshots,
  restoreFromJsonPayload,
  restoreFromSnapshotId,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const [diagnostics, snapshots] = await Promise.all([
      getStorageDiagnostics(),
      listSnapshots(),
    ]);
    return NextResponse.json(
      { diagnostics, snapshots },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudo consultar el estado de respaldos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = (await request.json().catch(() => null)) as
      | { action?: string; label?: string; snapshotId?: string; payload?: unknown }
      | null;

    if (!body?.action) {
      return NextResponse.json(
        { error: "Falta la acción de respaldo." },
        { status: 400 }
      );
    }

    if (body.action === "snapshot") {
      const label =
        typeof body.label === "string" && body.label.trim()
          ? body.label.trim().slice(0, 80)
          : "Respaldo manual";
      const snapshot = await createManualSnapshot(label);
      return NextResponse.json({ snapshot }, { status: 201 });
    }

    if (body.action === "restore-snapshot") {
      if (typeof body.snapshotId !== "string" || !body.snapshotId.trim()) {
        return NextResponse.json(
          { error: "Falta snapshotId." },
          { status: 400 }
        );
      }
      const restored = await restoreFromSnapshotId(body.snapshotId.trim());
      if (!restored) {
        return NextResponse.json(
          { error: "Punto de respaldo no encontrado." },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, updatedAt: restored.updatedAt });
    }

    if (body.action === "restore-json") {
      const result = await restoreFromJsonPayload(body.payload);
      if (result.error || !result.db) {
        return NextResponse.json(
          { error: result.error ?? "Respaldo JSON inválido." },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true, updatedAt: result.db.updatedAt });
    }

    return NextResponse.json(
      { error: "Acción de respaldo no válida." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la solicitud de respaldo." },
      { status: 500 }
    );
  }
}
