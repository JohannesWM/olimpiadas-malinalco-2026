"use client";

import { Mexico68TrackRule } from "./Mexico68Brand";

export function PapelPicadoBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`w-full overflow-hidden ${compact ? "py-0.5" : "py-1"}`} aria-hidden="true">
      <Mexico68TrackRule color="crimson" />
    </div>
  );
}
