import { getCurrentSession } from "@/lib/auth";
import { getPublicOlympicsState } from "@/lib/store";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [state, session] = await Promise.all([
    getPublicOlympicsState(),
    getCurrentSession(),
  ]);

  const initialAdmin =
    session && session.role === "admin"
      ? { userId: session.userId, name: session.name, role: session.role }
      : null;

  return <AdminDashboard initialState={state} initialAdmin={initialAdmin} />;
}
