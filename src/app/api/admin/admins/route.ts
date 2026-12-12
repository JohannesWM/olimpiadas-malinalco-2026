import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-helpers";
import { hashPassword, normalizeName } from "@/lib/auth";
import { mutateDatabase, readDatabase } from "@/lib/store";
import { createAdminSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const db = await readDatabase();
  return NextResponse.json({
    admins: db.admins.map((a) => ({
      id: a.id,
      name: a.name,
      createdAt: a.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 }
      );
    }

    const { name, password } = parsed.data;
    const normalized = normalizeName(name);

    const result = await mutateDatabase<{
      admin?: { id: string; name: string; createdAt: string };
      err?: string;
    }>((db) => {
      if (db.admins.some((a) => a.normalizedName === normalized)) {
        return { err: "Ya existe un administrador con ese nombre." };
      }
      if (db.participants.some((p) => p.normalizedName === normalized)) {
        return { err: "Ya existe un participante con ese nombre." };
      }
      const created = {
        id: `admin-${crypto.randomUUID().slice(0, 8)}`,
        name: name.trim(),
        normalizedName: normalized,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.admins.push(created);
      return {
        admin: {
          id: created.id,
          name: created.name,
          createdAt: created.createdAt,
        },
      };
    });

    if (result.err) {
      return NextResponse.json({ error: result.err }, { status: 409 });
    }
    return NextResponse.json({ admin: result.admin }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear el administrador." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Falta el ID de administrador." }, { status: 400 });
  }
  if (id === session.userId) {
    return NextResponse.json(
      { error: "No puedes eliminar tu propia cuenta mientras estás conectado." },
      { status: 400 }
    );
  }

  const result = await mutateDatabase<{ ok?: boolean; err?: string; status?: number }>(
    (db) => {
      if (db.admins.length <= 1) {
        return { err: "Debe existir al menos un administrador.", status: 400 };
      }
      const idx = db.admins.findIndex((a) => a.id === id);
      if (idx === -1) return { err: "Administrador no encontrado.", status: 404 };
      db.admins.splice(idx, 1);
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
