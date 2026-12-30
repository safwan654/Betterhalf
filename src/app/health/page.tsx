"use client";

import { format, parseISO } from "date-fns";
import DailyCards from "@/components/health/daily-cards";
import WeeklyTimeline from "@/components/dashboard/weekly-timeline";
import Header from "@/components/layout/header";
import CycleTracker from "@/components/spiritual/CycleTracker";
import { useGlobal } from "@/context/GlobalContext";

export default function HealthPage() {
  const { globalSelectedDate } = useGlobal();
  return (
    <div className="min-h-screen pb-36 text-ink">
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-black">Health</h2>
          <span className="text-sm font-bold text-muted-ink">{format(parseISO(globalSelectedDate), "EEE d MMM")}</span>
        </div>
        <CycleTracker />
        <section className="glass-panel rounded-3xl p-4 shadow-sm"><WeeklyTimeline /></section>
        <DailyCards />
      </main>
    </div>
  );
}
