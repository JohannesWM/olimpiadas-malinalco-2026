import { getPublicOlympicsState } from "@/lib/store";
import { TvBoard } from "@/components/TvBoard";

export const dynamic = "force-dynamic";

export default async function TvPage() {
  const state = await getPublicOlympicsState();
  return <TvBoard initialState={state} />;
}
