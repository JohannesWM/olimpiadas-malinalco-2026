import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { mutateDatabase } from "@/lib/store";
import { createAnnouncementSchema } from "@/lib/validation";
import type { Announcement } from "@/lib/types";

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Anuncio inválido." },
        { status: 400 }
      );
    }

    const announcement = await mutateDatabase<Announcement>((db) => {
      const created: Announcement = {
        id: `ann-${crypto.randomUUID().slice(0, 8)}`,
        title: parsed.data.title,
        message: parsed.data.message,
        priority: parsed.data.priority,
        createdAt: new Date().toISOString(),
        author: session.name,
      };
      db.announcements.unshift(created);
      return created;
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo publicar el anuncio." },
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
    return NextResponse.json({ error: "Falta el ID del anuncio." }, { status: 400 });
  }

  const removed = await mutateDatabase((db) => {
    const idx = db.announcements.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    db.announcements.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Anuncio no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
