import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { FOOTBALL_ALLIANCES } from "@/lib/constants";
import {
  generateKnockoutBracket,
  generatePresetBracket,
  propagateBracketWinners,
} from "@/lib/standings";
import { mutateDatabase } from "@/lib/store";
import {
  generateBracketSchema,
  updateBracketMatchSchema,
} from "@/lib/validation";
import type { DisciplineBracket } from "@/lib/types";

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = generateBracketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const { disciplineId, shuffle, useOfficialPreset, delegationIds } = parsed.data;
    const result = await mutateDatabase<{
      bracket?: DisciplineBracket;
      err?: string;
      status?: number;
    }>((db) => {
      const disc = db.disciplines.find((d) => d.id === disciplineId);
      if (!disc) return { err: "Disciplina no encontrada.", status: 404 };
      if (!disc.hasBracket) {
        return {
          err: "Esta disciplina no utiliza cuadro de eliminación directa.",
          status: 400,
        };
      }

      let matches;
      if (useOfficialPreset) {
        matches = generatePresetBracket(disciplineId);
      } else if (disciplineId === "futbol" && !delegationIds) {
        matches = generateKnockoutBracket(
          disciplineId,
          FOOTBALL_ALLIANCES.map((a) => a.id),
          shuffle
        );
      } else {
        const validTeamSet = new Set([
          ...db.delegations.map((d) => d.id),
          ...FOOTBALL_ALLIANCES.map((a) => a.id),
        ]);
        const participatingIds = delegationIds
          ? Array.from(new Set(delegationIds.filter((id) => validTeamSet.has(id))))
          : db.delegations.map((d) => d.id);

        if (participatingIds.length < 2) {
          return {
            err: "Se necesitan al menos 2 equipos para sortear un cuadro.",
            status: 400,
          };
        }

        matches = generateKnockoutBracket(
          disciplineId,
          participatingIds,
          shuffle
        );
      }
      const bracket: DisciplineBracket = {
        disciplineId,
        updatedAt: new Date().toISOString(),
        matches,
      };

      const idx = db.brackets.findIndex((b) => b.disciplineId === disciplineId);
      if (idx >= 0) db.brackets[idx] = bracket;
      else db.brackets.push(bracket);

      return { bracket };
    });

    if (result.err) {
      return NextResponse.json(
        { error: result.err },
        { status: result.status ?? 404 }
      );
    }
    return NextResponse.json({ bracket: result.bracket }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo generar el cuadro." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = updateBracketMatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const result = await mutateDatabase<{
      bracket?: DisciplineBracket;
      err?: string;
      status?: number;
    }>((db) => {
      const bracket = db.brackets.find(
        (b) => b.disciplineId === data.disciplineId
      );
      if (!bracket) {
        return { err: "Cuadro no encontrado. Genera el sorteo primero.", status: 404 };
      }

      const match = bracket.matches.find((m) => m.id === data.matchId);
      if (!match) return { err: "Partido no encontrado.", status: 404 };

      if (data.delegationAId !== undefined) match.delegationAId = data.delegationAId;
      if (data.delegationBId !== undefined) match.delegationBId = data.delegationBId;
      if (data.scoreA !== undefined) match.scoreA = data.scoreA;
      if (data.scoreB !== undefined) match.scoreB = data.scoreB;
      if (data.winnerId !== undefined) {
        if (
          data.winnerId !== null &&
          data.winnerId !== match.delegationAId &&
          data.winnerId !== match.delegationBId
        ) {
          return {
            err: "El ganador debe ser una de las dos delegaciones del partido.",
            status: 400,
          };
        }
        match.winnerId = data.winnerId;
      }
      if (data.court !== undefined) match.court = data.court;

      bracket.matches = propagateBracketWinners(bracket.matches);
      bracket.updatedAt = new Date().toISOString();
      return { bracket };
    });

    if (result.err) {
      return NextResponse.json(
        { error: result.err },
        { status: result.status ?? 404 }
      );
    }
    return NextResponse.json({ bracket: result.bracket });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el partido." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const disciplineId = searchParams.get("disciplineId");
  if (!disciplineId) {
    return NextResponse.json({ error: "Falta disciplineId." }, { status: 400 });
  }

  const removed = await mutateDatabase((db) => {
    const idx = db.brackets.findIndex((b) => b.disciplineId === disciplineId);
    if (idx === -1) return false;
    db.brackets.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Cuadro no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
