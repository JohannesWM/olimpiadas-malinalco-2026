import { NextResponse } from "next/server";
import { getCurrentSession } from "./auth";
import type { SessionPayload } from "./types";

export async function requireAdmin(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Acceso denegado. Se requiere cuenta de administrador." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export async function requireSession(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Debes iniciar sesión para continuar." },
        { status: 401 }
      ),
    };
  }
  return { session };
}
