import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { updateScheduleSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();

    // Allow updating the global live headline independently
    if (typeof body.liveHeadline === "string" && !body.id) {
      const headline = body.liveHeadline.trim().slice(0, 200);
      await mutateDatabase((db) => {
        db.liveHeadline = headline;
      });
      return NextResponse.json({ liveHeadline: headline });
    }

    const parsed = updateScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await mutateDatabase((db) => {
      if (data.liveHeadline !== undefined) {
        db.liveHeadline = data.liveHeadline;
      }

      const item = db.schedule.find((s) => s.id === data.id);
      if (!item) return null;

      if (data.status !== undefined) {
        item.status = data.status;
      }
      if (data.time !== undefined) item.time = data.time;
      if (data.location !== undefined) item.location = data.location;
      if (data.liveNote !== undefined) item.liveNote = data.liveNote;
      return item;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Evento del programa no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el programa." },
      { status: 500 }
    );
  }
}
