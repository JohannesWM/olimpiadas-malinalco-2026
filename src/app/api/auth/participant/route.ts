import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  normalizeName,
  signSessionToken,
} from "@/lib/auth";
import { mutateDatabase, readDatabase } from "@/lib/store";
import { participantAuthSchema } from "@/lib/validation";
import type { Participant } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = participantAuthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const { name, delegationId, ageGroup } = parsed.data;
    const normalized = normalizeName(name);

    // Prevent passwordless login into an admin account
    const currentDb = await readDatabase();
    const matchingAdmin = currentDb.admins.find(
      (a) => a.normalizedName === normalized
    );
    if (matchingAdmin) {
      return NextResponse.json(
        {
          error:
            "Este nombre corresponde a una cuenta de administrador. Inicia sesión en la pestaña de Administrador con tu contraseña.",
          isAdminAccount: true,
        },
        { status: 403 }
      );
    }

    let isNew = false;
    const participant = await mutateDatabase<Participant>((db) => {
      const existing = db.participants.find(
        (p) => p.normalizedName === normalized
      );
      if (existing) {
        // Returning participant: never wipe an existing delegation with null or overwrite ageGroup.
        // Only apply a non-null delegation if explicitly selected.
        if (delegationId) {
          const validDelegation = db.delegations.some(
            (d) => d.id === delegationId
          );
          if (validDelegation) {
            existing.delegationId = delegationId;
          }
        }
        return existing;
      }

      isNew = true;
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
      return created;
    });

    const token = signSessionToken({
      userId: participant.id,
      name: participant.name,
      role: "participant",
    });

    const response = NextResponse.json({
      user: {
        userId: participant.id,
        name: participant.name,
        role: "participant" as const,
      },
      participant,
      isNew,
    });
    response.cookies.set({ ...getSessionCookieOptions(request), value: token });
    return response;
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar tu registro." },
      { status: 500 }
    );
  }
}
