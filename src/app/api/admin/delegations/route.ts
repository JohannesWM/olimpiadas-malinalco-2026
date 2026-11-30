import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { updateDelegationSchema } from "@/lib/validation";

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
