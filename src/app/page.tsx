"use client";

import CoupleLoveHero from "@/components/dashboard/CoupleLoveHero";
import StudioReminders from "@/components/dashboard/StudioReminders";
import { LoveStreak, VisitCard } from "@/components/dashboard/love-cards";
import QuickAdd from "@/components/dashboard/quick-add";
import TodayTiles, { DailyQuestion } from "@/components/dashboard/today-tiles";
import Header from "@/components/layout/header";
import CareCard from "@/components/spiritual/CareCard";
import { useGlobal } from "@/context/GlobalContext";

export default function HomePage() {
  const { activeUser, periodActive, sharePeriodStatus } = useGlobal();
  return (
    <div className="min-h-screen pb-36 text-ink">
      <Header />
      <main className="rise mx-auto flex max-w-md flex-col gap-3 px-4 pt-4">
        <CoupleLoveHero />
        <StudioReminders />
        {activeUser === "HUSBAND" && periodActive && sharePeriodStatus && <CareCard />}
        <VisitCard />
        <TodayTiles />
        <LoveStreak />
        <QuickAdd />
        <DailyQuestion />
      </main>
    </div>
  );
}
