"use client";

import { useState } from "react";
import { Calendar, Clock, MapPin, Radio } from "lucide-react";
import type { ScheduleItem, ScheduleStatus } from "@/lib/types";

interface ScheduleViewProps {
  schedule: ScheduleItem[];
}

const STATUS_BADGE: Record<
  ScheduleStatus,
  { label: string; className: string }
> = {
  live: {
    label: "EN VIVO",
    className: "bg-[#CE1126] text-white animate-pulse",
  },
  upcoming: {
    label: "Próximo",
    className: "bg-[#EFEAD9] text-[#565F59]",
  },
  completed: {
    label: "Completado",
    className: "bg-[#006847]/15 text-[#006847]",
  },
  delayed: {
    label: "Retrasado",
    className: "bg-[#FDF7E7] text-[#A87917] border border-[#A87917]/30",
  },
};

export function ScheduleView({ schedule }: ScheduleViewProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | ScheduleStatus>("all");

  const filtered =
    statusFilter === "all"
      ? schedule
      : schedule.filter((item) => item.status === statusFilter);

  const groups: {
    key: string;
    dayLabel: string;
    block: string;
    items: ScheduleItem[];
  }[] = [];
  for (const item of filtered) {
    const key = `${item.day}-${item.block}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, dayLabel: item.dayLabel, block: item.block, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-black text-[#006847]">
            Programa Oficial · 26 Dic 2026 (10:00–19:30)
          </h2>
          <p className="text-xs text-[#565F59]">
            16 competencias, comida y premiación · Pádel y Bádminton se juegan en paralelo (17:30–19:00)
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[#DED6C5] bg-white p-1 text-xs font-bold">
          {[
            { id: "all", label: "Todos" },
            { id: "live", label: "En vivo" },
            { id: "upcoming", label: "Próximos" },
            { id: "completed", label: "Hechos" },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setStatusFilter(opt.id as "all" | ScheduleStatus)}
              className={`rounded-lg px-3 py-1.5 transition ${
                statusFilter === opt.id
                  ? "bg-[#006847] text-white shadow-xs"
                  : "text-[#565F59] hover:text-[#161B18]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-[#DED6C5] bg-white p-8 text-center text-sm text-[#565F59]">
          No hay eventos con este filtro en este momento.
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-[#DED6C5] bg-[#F7F4EC] px-5 py-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#CE1126]" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#CE1126]">
                    {group.dayLabel}
                  </span>
                  <span className="text-[#DED6C5]">·</span>
                  <h3 className="font-display text-sm font-extrabold text-[#006847]">
                    {group.block}
                  </h3>
                </div>
                <span className="text-xs font-medium text-[#565F59]">
                  {group.items.length} evento{group.items.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="divide-y divide-[#EFEAD9]">
                {group.items.map((item) => {
                  const badge = STATUS_BADGE[item.status];
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        item.status === "live" ? "bg-[#CE1126]/5" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1.5 font-display text-xs font-extrabold tabular-nums text-[#161B18] sm:text-sm">
                          <Clock className="h-3.5 w-3.5 text-[#CE1126]" />
                          {item.time}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display text-sm font-bold text-[#161B18] sm:text-base">
                              {item.title}
                            </h4>
                            <span
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${badge.className}`}
                            >
                              {item.status === "live" && (
                                <Radio className="h-3 w-3" />
                              )}
                              {badge.label}
                            </span>
                          </div>
                          {item.subtitle && (
                            <p className="mt-0.5 text-xs text-[#565F59]">
                              {item.subtitle}
                            </p>
                          )}
                          {item.liveNote && (
                            <p className="mt-1 inline-block rounded-lg border border-[#A87917]/30 bg-[#FDF7E7] px-2.5 py-1 text-xs font-semibold text-[#161B18]">
                              Nota en vivo: {item.liveNote}
                            </p>
                          )}
                        </div>
                      </div>

                      {item.location && (
                        <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-[#565F59] sm:ml-4">
                          <MapPin className="h-3.5 w-3.5 text-[#006847]" />
                          {item.location}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
