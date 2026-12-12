import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { createDelegationSchema, updateDelegationSchema } from "@/lib/validation";
import type { Delegation } from "@/lib/types";

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createDelegationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos de delegación inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const created = await mutateDatabase<Delegation>((db) => {
      const delegation: Delegation = {
        id: `del-${crypto.randomUUID().slice(0, 8)}`,
        name: data.name,
        shortName: data.shortName.toUpperCase(),
        color: data.color,
        paliacateName: data.paliacateName,
        flagEmoji: data.flagEmoji,
        captainName: data.captainName,
        capacity: data.capacity,
        motto: data.motto || undefined,
      };
      db.delegations.push(delegation);
      return delegation;
    });

    return NextResponse.json({ delegation: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear la delegación." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = updateDelegationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos de delegación inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await mutateDatabase((db) => {
      const del = db.delegations.find((d) => d.id === data.id);
      if (!del) return null;

      if (data.name !== undefined) del.name = data.name;
      if (data.shortName !== undefined) del.shortName = data.shortName.toUpperCase();
      if (data.color !== undefined) del.color = data.color;
      if (data.paliacateName !== undefined) del.paliacateName = data.paliacateName;
      if (data.flagEmoji !== undefined) del.flagEmoji = data.flagEmoji;
      if (data.captainName !== undefined) del.captainName = data.captainName;
      if (data.capacity !== undefined) del.capacity = data.capacity;
      if (data.motto !== undefined) del.motto = data.motto;

      return del;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Delegación no encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ delegation: updated });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar la delegación." },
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
    return NextResponse.json({ error: "Falta el ID de delegación." }, { status: 400 });
  }

  const result = await mutateDatabase<{ ok?: boolean; err?: string; status?: number }>(
    (db) => {
      const idx = db.delegations.findIndex((d) => d.id === id);
      if (idx === -1) return { err: "Delegación no encontrada.", status: 404 };
      if (db.delegations.length <= 2) {
        return {
          err: "Debe haber al menos 2 delegaciones para competir.",
          status: 400,
        };
      }
      db.delegations.splice(idx, 1);
      for (const p of db.participants) {
        if (p.delegationId === id) {
          p.delegationId = null;
          p.isCaptain = false;
        }
      }
      return { ok: true };
    }
  );

  if (result.err) {
    return NextResponse.json(
      { error: result.err },
      { status: result.status ?? 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
