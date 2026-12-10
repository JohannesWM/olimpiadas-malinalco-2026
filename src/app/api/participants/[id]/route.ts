import { NextResponse } from "next/server";
import { requireAdmin, requireSession } from "@/lib/api-helpers";
import { normalizeName } from "@/lib/auth";
import { mutateDatabase } from "@/lib/store";
import { updateParticipantSchema } from "@/lib/validation";
import type { Participant } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireSession();
  if (error) return error;

  const { id } = await context.params;

  // Participants can only edit themselves; admins can edit anyone
  if (session.role !== "admin" && session.userId !== id) {
    return NextResponse.json(
      { error: "Solo puedes modificar tu propio perfil." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const result = await mutateDatabase<{
      participant?: Participant;
      err?: string;
      status?: number;
    }>((db) => {
      const target = db.participants.find((p) => p.id === id);
      if (!target) return { err: "Participante no encontrado.", status: 404 };

      const data = parsed.data;
      const previousDelegationId = target.delegationId;
      const previousName = target.name;

      if (data.name !== undefined && session.role === "admin") {
        const nextNormalized = normalizeName(data.name);
        if (db.admins.some((a) => a.normalizedName === nextNormalized)) {
          return {
            err: "Ese nombre corresponde a una cuenta de administrador.",
            status: 409,
          };
        }
        if (
          db.participants.some(
            (p) => p.id !== target.id && p.normalizedName === nextNormalized
          )
        ) {
          return {
            err: "Ya existe otro participante con ese nombre.",
            status: 409,
          };
        }
        target.name = data.name;
        target.normalizedName = nextNormalized;
      }

      if (data.delegationId !== undefined) {
        if (
          data.delegationId === null ||
          db.delegations.some((d) => d.id === data.delegationId)
        ) {
          if (data.delegationId !== previousDelegationId && previousDelegationId) {
            const prevDel = db.delegations.find((d) => d.id === previousDelegationId);
            if (prevDel && prevDel.captainName === previousName) {
              prevDel.captainName = "Por sortear (Draft)";
            }
            if (target.isCaptain && data.isCaptain !== true) {
              target.isCaptain = false;
            }
          }
          target.delegationId = data.delegationId;
        }
      }

      if (data.ageGroup !== undefined) {
        target.ageGroup = data.ageGroup;
      }

      if (data.isCaptain !== undefined && session.role === "admin") {
        target.isCaptain = data.isCaptain;
        if (target.delegationId) {
          const del = db.delegations.find((d) => d.id === target.delegationId);
          if (data.isCaptain) {
            for (const other of db.participants) {
              if (other.id !== target.id && other.delegationId === target.delegationId) {
                other.isCaptain = false;
              }
            }
            if (del) {
              del.captainName = target.name;
            }
          } else if (del && (del.captainName === target.name || del.captainName === previousName)) {
            del.captainName = "Por sortear (Draft)";
          }
        }
      } else if (
        data.name !== undefined &&
        target.isCaptain &&
        target.delegationId
      ) {
        const del = db.delegations.find((d) => d.id === target.delegationId);
        if (del && del.captainName === previousName) {
          del.captainName = target.name;
        }
      }

      if (data.disciplineIds !== undefined) {
        const validIds = new Set(db.disciplines.map((d) => d.id));
        target.disciplineIds = Array.from(
          new Set(data.disciplineIds.filter((did) => validIds.has(did)))
        );
      }

      return { participant: target };
    });

    if (result.err) {
      return NextResponse.json(
        { error: result.err },
        { status: result.status ?? 404 }
      );
    }

    return NextResponse.json({ participant: result.participant });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el participante." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  const removed = await mutateDatabase((db) => {
    const idx = db.participants.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    const [target] = db.participants.splice(idx, 1);
    if (target.isCaptain && target.delegationId) {
      const del = db.delegations.find((d) => d.id === target.delegationId);
      if (del && del.captainName === target.name) {
        del.captainName = "Por sortear (Draft)";
      }
    }
    return true;
  });

  if (!removed) {
    return NextResponse.json(
      { error: "Participante no encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
