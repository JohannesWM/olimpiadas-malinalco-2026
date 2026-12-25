import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { createJudgeScoreSchema } from "@/lib/validation";
import type { JudgeScore } from "@/lib/types";

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createJudgeScoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Calificación inválida." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const result = await mutateDatabase<{ score?: JudgeScore; err?: string }>(
      (db) => {
        if (!db.delegations.some((d) => d.id === data.delegationId)) {
          return { err: "Equipo no encontrado." };
        }
        const score: JudgeScore = {
          id: `jdg-${crypto.randomUUID().slice(0, 8)}`,
          disciplineId: data.disciplineId,
          delegationId: data.delegationId,
          judgeName: data.judgeName,
          ritmo: data.ritmo,
          creatividad: data.creatividad,
          tecnica: data.tecnica,
          espectaculo: data.espectaculo,
          createdAt: new Date().toISOString(),
        };
        db.judgeScores.push(score);
        return { score };
      }
    );

    if (result.err) {
      return NextResponse.json({ error: result.err }, { status: 404 });
    }
    return NextResponse.json({ score: result.score }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo guardar la calificación." },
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
    return NextResponse.json(
      { error: "Falta el ID de calificación." },
      { status: 400 }
    );
  }

  const removed = await mutateDatabase((db) => {
    const idx = db.judgeScores.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    db.judgeScores.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json(
      { error: "Calificación no encontrada." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
