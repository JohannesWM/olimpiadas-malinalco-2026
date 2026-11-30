import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null, participant: null });
  }

  if (session.role === "participant") {
    const db = await readDatabase();
    const participant =
      db.participants.find((p) => p.id === session.userId) ?? null;
    if (!participant) {
      return NextResponse.json({ user: null, participant: null });
    }
    return NextResponse.json({
      user: {
        userId: session.userId,
        name: participant.name,
        role: session.role,
      },
      participant,
    });
  }

  return NextResponse.json({
    user: {
      userId: session.userId,
      name: session.name,
      role: session.role,
    },
    participant: null,
  });
}
