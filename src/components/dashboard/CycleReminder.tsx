"use client";

import Link from "next/link";
import { useGlobal } from "@/context/GlobalContext";
import { forecast } from "@/lib/cycle";

/** On her own home page, when her period is close or late */
export default function CycleReminder() {
  const { activeUser, periodActive, periodStartDate, periodCycles, cycleSettings, ovulationLogs } = useGlobal();
  if (activeUser !== "WIFE" || periodActive || !periodCycles.length) return null;
  const days = forecast({ cycles: periodCycles, periodActive, periodStartDate, settings: cycleSettings, logs: ovulationLogs }).info?.daysUntilNextPeriod;
  // After two weeks it stops asking
  if (days === undefined || days > 3 || days < -14) return null;
  return (
    <Link href="/health" className="flex flex-col gap-1 rounded-3xl border border-rose-200 bg-rose-100 p-4 text-sm font-semibold active:scale-[0.98]">
      <span className="font-black">🌸 {days > 1 ? `Your period may start in ${days} days` : days === 1 ? "Your period may start tomorrow" : days === 0 ? "Your period may start today" : `Your period is ${-days} ${days === -1 ? "day" : "days"} late`}</span>
      <span>{days > 0 ? "A good time to pack what you need." : "Tap to mark it when it starts."}</span>
    </Link>
  );
}
