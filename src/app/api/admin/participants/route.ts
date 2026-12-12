import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { normalizeName } from "@/lib/auth";
import { mutateDatabase } from "@/lib/store";
import { createParticipantSchema } from "@/lib/validation";
import type { Participant } from "@/lib/types";

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const { name, delegationId, ageGroup } = parsed.data;
    const normalized = normalizeName(name);

    const result = await mutateDatabase<{
      participant?: Participant;
      err?: string;
      status?: number;
    }>((db) => {
      if (db.admins.some((a) => a.normalizedName === normalized)) {
        return {
          err: "Ese nombre corresponde a una cuenta de administrador.",
          status: 409,
        };
      }
      if (db.participants.some((p) => p.normalizedName === normalized)) {
        return {
          err: "Ya existe un participante con ese nombre.",
          status: 409,
        };
      }

      const validDelegationId =
        delegationId && db.delegations.some((d) => d.id === delegationId)
          ? delegationId
          : null;

      const created: Participant = {
        id: `part-${crypto.randomUUID().slice(0, 8)}`,
        name: name.trim(),
        normalizedName: normalized,
        delegationId: validDelegationId,
        ageGroup: ageGroup ?? "adulto",
        isCaptain: false,
        disciplineIds: [],
        createdAt: new Date().toISOString(),
      };
      db.participants.push(created);
      return { participant: created };
    });

    if (result.err) {
      return NextResponse.json(
        { error: result.err },
        { status: result.status ?? 409 }
      );
    }
    return NextResponse.json({ participant: result.participant }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear el participante." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json().catch(() => ({}));
    if (body?.action !== "auto-assign") {
      return NextResponse.json({ error: "Acción no soportada." }, { status: 400 });
    }

    const result = await mutateDatabase<{ assignedCount: number; err?: string }>(
      (db) => {
        if (db.delegations.length === 0) {
          return { assignedCount: 0, err: "No hay delegaciones disponibles." };
        }

        const unassigned = db.participants.filter((p) => !p.delegationId);
        if (unassigned.length === 0) {
          return { assignedCount: 0 };
        }

        const memberCount = (delId: string) =>
          db.participants.filter((p) => p.delegationId === delId).length;
        const kidCount = (delId: string) =>
          db.participants.filter(
            (p) => p.delegationId === delId && p.ageGroup === "nino"
          ).length;

        // Shuffle unassigned participants so the Draft feels fair & randomized
        const shuffle = <T,>(arr: T[]) => {
          const copy = [...arr];
          for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
          }
          return copy;
        };

        const kids = shuffle(unassigned.filter((p) => p.ageGroup === "nino"));
        const adults = shuffle(unassigned.filter((p) => p.ageGroup !== "nino"));

        let assignedCount = 0;

        // 1. Distribute kids across delegations with fewest kids and open capacity first
        for (const kid of kids) {
          const sorted = [...db.delegations].sort((a, b) => {
            const kidDiff = kidCount(a.id) - kidCount(b.id);
            if (kidDiff !== 0) return kidDiff;
            const freeA = a.capacity - memberCount(a.id);
            const freeB = b.capacity - memberCount(b.id);
            if (freeB !== freeA) return freeB - freeA;
            return memberCount(a.id) - memberCount(b.id);
          });
          kid.delegationId = sorted[0].id;
          assignedCount++;
        }

        // 2. Distribute adults into delegations with open capacity first, then fewest members
        for (const adult of adults) {
          const withRoom = db.delegations.filter(
            (d) => memberCount(d.id) < d.capacity
          );
          const pool = withRoom.length > 0 ? withRoom : db.delegations;
          const sorted = [...pool].sort((a, b) => {
            const countDiff = memberCount(a.id) - memberCount(b.id);
            if (countDiff !== 0) return countDiff;
            return (b.capacity - memberCount(b.id)) - (a.capacity - memberCount(a.id));
          });
          adult.delegationId = sorted[0].id;
          assignedCount++;
        }

        return { assignedCount };
      }
    );

    if (result.err) {
      return NextResponse.json({ error: result.err }, { status: 400 });
    }
    return NextResponse.json({ assignedCount: result.assignedCount });
  } catch {
    return NextResponse.json(
      { error: "No se pudo ejecutar la asignación automática." },
      { status: 500 }
    );
  }
}
