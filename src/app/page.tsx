import { getCurrentSession } from "@/lib/auth";
import { getPublicOlympicsState, readDatabase } from "@/lib/store";
import { OlympicsApp } from "@/components/OlympicsApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [state, session] = await Promise.all([
    getPublicOlympicsState(),
    getCurrentSession(),
  ]);

  let initialParticipant = null;
  let initialUser = session
    ? {
        userId: session.userId,
        name: session.name,
        role: session.role,
      }
    : null;

  if (session?.role === "participant") {
    const db = await readDatabase();
    initialParticipant =
      db.participants.find((p) => p.id === session.userId) ?? null;
    if (!initialParticipant) {
      initialUser = null;
    } else {
      initialUser = {
        userId: session.userId,
        name: initialParticipant.name,
        role: session.role,
      };
    }
  }

  return (
    <OlympicsApp
      initialState={state}
      initialUser={initialUser}
      initialParticipant={initialParticipant}
    />
  );
}
