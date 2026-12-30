"use client";

import { useMemo, useState } from "react";
import { addMonths, format, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useGlobal } from "@/context/GlobalContext";
import { DayKind, Forecast, calendarDays } from "@/lib/cycle";
import { cn } from "@/lib/utils";

const LOOK: Record<DayKind, [string, string]> = {
  period: ["Period", "bg-rose-300"], expected: ["Expected", "border-2 border-dashed border-rose-400"], fertile: ["Fertile", "bg-purple-200"], ovulation: ["Ovulation", "bg-amber-300"],
};

export default function CycleCalendar({ forecast, onDay }: { forecast: Forecast; onDay: (date: string) => void }) {
  const { periodCycles, ovulationLogs } = useGlobal();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const today = format(new Date(), "yyyy-MM-dd");
  const kinds = useMemo(() => calendarDays(periodCycles, forecast), [periodCycles, forecast]);
  const arrow = "flex h-10 w-10 items-center justify-center rounded-full bg-sunk";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <button aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} className={arrow}><ChevronLeft className="h-5 w-5" /></button>
        <span className="text-base font-black">{format(month, "MMMM yyyy")}</span>
        <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className={arrow}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} aria-hidden className="text-xs font-bold text-muted-ink">{d}</span>)}
        {Array.from({ length: getDay(month) }, (_, i) => <span key={`gap${i}`} />)}
        {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
          const date = `${format(month, "yyyy-MM")}-${String(i + 1).padStart(2, "0")}`, kind = kinds[date];
          return (
            <button key={date} disabled={date > today} onClick={() => onDay(date)} aria-label={[format(new Date(month.getFullYear(), month.getMonth(), i + 1), "d MMMM"), kind && LOOK[kind][0], ovulationLogs[date] && "has notes"].filter(Boolean).join(", ")}
              className={cn("relative flex aspect-square items-center justify-center rounded-full text-sm font-bold", kind && LOOK[kind][1], date === today && "ring-2 ring-ink ring-offset-1")}>
              {i + 1}
              {ovulationLogs[date] && <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-ink" />}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted-ink">
        {Object.values(LOOK).map(([name, color]) => <span key={name} className="flex items-center gap-1.5"><span className={cn("h-3.5 w-3.5 rounded-full", color)} />{name}</span>)}
      </div>
      <p className="text-xs font-semibold text-muted-ink">Tap a day to add or see how you felt.</p>
    </div>
  );
}
