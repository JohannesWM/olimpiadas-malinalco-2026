import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { awardMedalSchema } from "@/lib/validation";
import type { MedalAward } from "@/lib/types";

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = awardMedalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos de medalla inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const result = await mutateDatabase<{ award?: MedalAward; err?: string }>((db) => {
      const discipline = db.disciplines.find((d) => d.id === data.disciplineId);
      if (!discipline) return { err: "Disciplina no encontrada." };

      const delegation = db.delegations.find((d) => d.id === data.delegationId);
      if (!delegation) return { err: "Delegación no encontrada." };

      // Resolve participant names from IDs if provided (deduplicated)
      const participantIds = Array.from(
        new Set(
          data.participantIds.filter((pid) =>
            db.participants.some((p) => p.id === pid)
          )
        )
      );
      const resolvedNames =
        data.participantNames.length > 0
          ? data.participantNames
          : participantIds
              .map((pid) => db.participants.find((p) => p.id === pid)?.name)
              .filter((n): n is string => Boolean(n));

      const award: MedalAward = {
        id: `med-${crypto.randomUUID().slice(0, 8)}`,
        disciplineId: data.disciplineId,
        delegationId: data.delegationId,
        medal: data.medal,
        participantIds,
        participantNames: resolvedNames,
        scoreLabel: data.scoreLabel || undefined,
        awardedAt: new Date().toISOString(),
        awardedBy: session.name,
      };

      db.medalAwards.push(award);
      return { award };
    });

    if (result.err) {
      return NextResponse.json({ error: result.err }, { status: 404 });
    }

    return NextResponse.json({ award: result.award }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo registrar la medalla." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Falta el ID de medalla." }, { status: 400 });
  }

  const removed = await mutateDatabase((db) => {
    const idx = db.medalAwards.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    db.medalAwards.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Medalla no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
