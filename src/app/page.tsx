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
  if (session?.role === "participant") {
    const db = await readDatabase();
    initialParticipant =
      db.participants.find((p) => p.id === session.userId) ?? null;
  }

  return (
    <OlympicsApp
      initialState={state}
      initialUser={
        session
          ? {
              userId: session.userId,
              name: session.name,
              role: session.role,
            }
          : null
      }
      initialParticipant={initialParticipant}
    />
  );
}
