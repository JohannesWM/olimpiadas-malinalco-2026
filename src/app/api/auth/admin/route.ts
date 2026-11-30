import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  normalizeName,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { readDatabase } from "@/lib/store";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Credenciales inválidas." },
        { status: 400 }
      );
    }

    const { name, password } = parsed.data;
    const normalized = normalizeName(name);
    const db = await readDatabase();

    const admin = db.admins.find((a) => a.normalizedName === normalized);
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Nombre de administrador o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: admin.id,
      name: admin.name,
      role: "admin",
    });

    const response = NextResponse.json({
      user: {
        userId: admin.id,
        name: admin.name,
        role: "admin" as const,
      },
    });
    response.cookies.set({ ...getSessionCookieOptions(request), value: token });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Error al iniciar sesión de administrador." },
      { status: 500 }
    );
  }
}
