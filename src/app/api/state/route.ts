import { NextResponse } from "next/server";
import { getPublicOlympicsState } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getPublicOlympicsState();
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
