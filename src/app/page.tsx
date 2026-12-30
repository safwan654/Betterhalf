"use client";

import { Fragment } from "react";
import { money } from "@/lib/money";
import { useGlobal, initialPrayers, Task } from "@/context/GlobalContext";
import Header from "@/components/layout/header";
import WeeklyTimeline from "@/components/dashboard/weekly-timeline";
import EntryAnimation from "@/components/animations/EntryAnimation";
import CoupleLoveHero from "@/components/dashboard/CoupleLoveHero";
import StudioReminders from "@/components/dashboard/StudioReminders";
import CycleReminder from "@/components/dashboard/CycleReminder";
import NextPrayers from "@/components/dashboard/NextPrayers";
import CoupleQuestionWidget from "@/components/dashboard/CoupleQuestionWidget";
import CareCard from "@/components/spiritual/CareCard";
import { MOOD_CONFIGS } from "@/lib/journal";
import { 
  Heart, 
  Sparkles, 
  CheckSquare, 
  Wallet, 
  Clock, 
  Check, 
  X, 
  Flame, 
  Gamepad2, 
  CalendarClock,
  BookHeart,
  Lock,
  Pencil,
  ChevronRight
} from "lucide-react";
import Link from "next/link";

export default function Dashboard() {
  const { 
    relationshipMode, 
    activeUser, 
    husbandName, 
    wifeName,
    prayersByDate, 
    tasks, 
    setTasks, 
    financeTransactions, 
    liquidBalances, 
    currencies, 
    globalSelectedDate,
    periodActive, 
    sharePeriodStatus,
    journalEntries
  } = useGlobal();

  const todayStr = new Date().toISOString().split("T")[0];
  const isSelectedToday = globalSelectedDate === todayStr;

  const activeTasks = tasks.filter(t => !t.completed);
  const currentTasks = tasks.filter(t => {
    if (t.due === globalSelectedDate) return true;
    if (isSelectedToday && (t.due === "Today" || !t.due)) return true;
    return false;
  });

  const toggleTaskComplete = (id: string) => {
    const updated = tasks.map(t => {
      if (t.id === id) {
        const isComp = !t.completed;
        return { ...t, completed: isComp, completedAt: isComp ? Date.now() : undefined };
      }
      return t;
    });
    setTasks(updated);
  };

  const currentPrayers = prayersByDate[globalSelectedDate] || initialPrayers;
  const pendingBills = financeTransactions.filter(t => t.type === "PENDING");

  return (
    <div className="min-h-screen pb-36 text-ink dark:text-zinc-100 transition-colors duration-300">
      <Header />
      
      <main className="mx-auto max-w-md px-4 rise pt-4 pb-12 flex flex-col gap-5">
        
        {/* 1. Signature Couple² Love, Days Together & Heartbeat Hero */}
        <CoupleLoveHero />

        <NextPrayers />

        <CycleReminder />

        <StudioReminders />

        {/* 2. "Discover More About Each Other" Daily Couple Question */}
        <CoupleQuestionWidget />

        {/* 2b. Shared Journal for Two (Today's Moods & Lock-Reveal Diary) */}
        {(() => {
          const todayEntry = journalEntries[todayStr];
          const hasWife = !!todayEntry?.wife;
          const hasHusband = !!todayEntry?.husband;
          const bothWrote = hasWife && hasHusband;
          const wifeMood = todayEntry?.wife?.mood ? MOOD_CONFIGS[todayEntry.wife.mood] : null;
          const husbandMood = todayEntry?.husband?.mood ? MOOD_CONFIGS[todayEntry.husband.mood] : null;
          const isSpicy = todayEntry?.wife?.mood === "SPICY" || todayEntry?.husband?.mood === "SPICY";

          return (
            <section className="glass-panel rounded-3xl p-5 border border-line shadow-sm flex flex-col gap-3.5 transition-all hover:border-brand-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-brand-500/10 text-brand-600">
                    <BookHeart className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-ink">
                      <span className="font-black">Shared Journal</span>
                    </h3>
                    <p className="text-[11px] font-bold text-muted-ink">Today&apos;s Moods &amp; Private Diary 🍒</p>
                  </div>
                </div>

                <Link
                  href="/journal"
                  className="text-[11px] font-extrabold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1 rounded-full border border-brand-200/60 transition-colors flex items-center gap-1 shadow-2xs"
                >
                  <span>Calendar</span>
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>

              {/* Mood Avatars & Status Banner */}
              <div className="flex items-center justify-between rounded-2xl bg-sunk p-3.5 border border-line">
                <div className="flex items-center gap-1.5">
                  {/* Wife Avatar Pill */}
                  <div className="flex items-center gap-1.5 bg-white px-2 py-1.5 rounded-xl border border-rose-100 shadow-2xs">
                    <span className="text-base">{wifeMood?.emoji || "👧"}</span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-rose-700">{wifeName}</span>
                      <span className="text-[10px] font-bold text-muted-ink">{wifeMood ? wifeMood.label.split(" ")[0] : "Thinking..."}</span>
                    </div>
                  </div>

                  {/* Heart / Flame Connection */}
                  <span className="text-xs">{isSpicy ? "🔥" : "🤍"}</span>

                  {/* Husband Avatar Pill */}
                  <div className="flex items-center gap-1.5 bg-white px-2 py-1.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-base">{husbandMood?.emoji || "👦"}</span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-emerald-700">{husbandName}</span>
                      <span className="text-[10px] font-bold text-muted-ink">{husbandMood ? husbandMood.label.split(" ")[0] : "Thinking..."}</span>
                    </div>
                  </div>
                </div>

                {/* Status Pill */}
                <div className="flex flex-col items-end">
                  <span className={`whitespace-nowrap text-[11px] font-black px-2.5 py-1 rounded-full border shadow-2xs ${
                    bothWrote
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : (hasWife || hasHusband)
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-brand-50 text-brand-600 border-brand-200"
                  }`}>
                    {bothWrote ? "Unlocked" : (hasWife || hasHusband) ? "1 Waiting 🔒" : "Write"}
                  </span>
                </div>
              </div>
            </section>
          );
        })()}

        {/* 3. Weekly Timeline */}
        <section className="glass-panel rounded-3xl p-5 shadow-sm border border-line">
          <WeeklyTimeline />
        </section>

        {/* 4. Husband Care Mode (Appears on Husband's Dashboard when Wife's Period is active) */}
        {activeUser === "HUSBAND" && periodActive && sharePeriodStatus && (
          <CareCard />
        )}

        {/* 5. Spiritual & Prayer Rhythm Card */}
        <section className="glass-panel rounded-3xl p-5 border border-line shadow-sm flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-brand-500/10 text-brand-500">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-black text-ink dark:text-zinc-200">
                <span className="font-black">Daily Prayers</span> 
              </h3>
            </div>
            <Link 
              href="/spiritual" 
              className="text-[11px] font-extrabold text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 px-2.5 py-1 rounded-full border border-brand-200/60 transition-colors"
            >
              Open Tracker →
            </Link>
          </div>

          {/* One row per person, one column per prayer */}
          <div className="grid grid-cols-[4.5rem_repeat(5,1fr)] items-center gap-y-2.5 text-xs">
            <span />
            {currentPrayers.map((prayer) => (
              <span key={prayer.id} className="text-center font-semibold text-muted-ink">{prayer.name}</span>
            ))}
            {([["husband", husbandName, "bg-mint text-leaf"], ["wife", wifeName, "bg-blush text-berry"]] as const).map(([person, name, fill]) => (
              <Fragment key={person}>
                <span className="truncate pr-2 font-bold text-ink">{name}</span>
                {currentPrayers.map((prayer) => {
                  const status = prayer[person];
                  const missed = status === "MISSED";
                  return (
                    <span
                      key={prayer.id}
                      role="img"
                      aria-label={`${name}, ${prayer.name}: ${status ? status.replace("_", " ").toLowerCase() : "not logged"}`}
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${
                        !status ? "border border-slate-300" : missed ? "border border-rose-500 text-rose-600" : `${fill} pop`
                      }`}
                    >
                      {missed ? <X className="h-3.5 w-3.5" /> : status ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                    </span>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </section>

        {/* 6. Shared Tasks & Chores Widget */}
        <section className="glass-panel rounded-3xl p-5 border border-line shadow-sm flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-brand-500/10 text-brand-600">
                <CheckSquare className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-black text-ink dark:text-zinc-200">
                <span className="font-black">Shared To-Dos</span>
              </h3>
            </div>
            <Link 
              href="/tasks" 
              className="text-[11px] font-extrabold whitespace-nowrap text-brand-600 bg-brand-50 hover:bg-brand-100 px-2.5 py-1 rounded-full border border-brand-200/60 transition-colors"
            >
              Manage Tasks →
            </Link>
          </div>

          {currentTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-4 text-slate-400 dark:text-zinc-500">
              <CheckSquare className="h-6 w-6 mb-2 opacity-30 text-brand-600" />
              <span className="text-xs font-bold text-muted-ink">
                {activeTasks.length > 0 ? `${activeTasks.length} active tasks scheduled` : "All caught up! 0 active tasks"}
              </span>
              <Link 
                href="/tasks" 
                className="mt-2 text-[11px] font-black bg-candy hover:bg-candy-deep text-cocoa px-3.5 py-1.5 rounded-full shadow-sm transition-all active:scale-95"
              >
                {activeTasks.length > 0 ? "View All Tasks" : "+ Add a Task"}
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {currentTasks.map((task) => (
                <div key={task.id || task.title} className="flex items-start justify-between p-3 rounded-2xl bg-white/95 dark:bg-zinc-900/60 border border-line/80 hover:border-amber-300 transition-colors shadow-2xs">
                  <div className="flex items-start gap-2.5 max-w-[70%]">
                    <button
                      onClick={() => toggleTaskComplete(task.id)}
                      className={`h-5 w-5 mt-0.5 rounded-lg border flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
                        task.completed 
                          ? "bg-amber-500 border-amber-500 text-white" 
                          : "border-slate-300 dark:border-zinc-700 hover:border-amber-500 bg-white"
                      }`}
                      aria-label="Toggle task completion"
                    >
                      {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-xs font-bold line-clamp-1 transition-all ${task.completed ? "line-through text-slate-400" : "text-ink dark:text-zinc-200"}`}>
                        {task.title}
                      </span>
                      <span className="text-[11px] font-bold text-muted-ink">{task.category}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                      task.urgency === "HIGH" 
                        ? "bg-rose-500/10 text-rose-500" 
                        : task.urgency === "MEDIUM" 
                        ? "bg-amber-500/10 text-amber-600" 
                        : "bg-slate-100 text-slate-600"
                    }`}>
                      {task.urgency}
                    </span>
                    <span className="text-[11px] font-bold text-muted-ink flex items-center gap-1">
                      <Clock className="h-2.5 w-2.5" /> {task.due}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7. Finance & Liquid Wealth Card */}
        <section className="glass-panel rounded-3xl p-5 border border-line shadow-sm flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-emerald-500/10 text-emerald-600">
                <Wallet className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-black text-ink dark:text-zinc-200">
                Our Money
              </h3>
            </div>
            <Link 
              href="/finance" 
              className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-200/60 transition-colors"
            >
              Go to Finance →
            </Link>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/50 border border-emerald-100">
            <div className="flex min-w-0 flex-col gap-1">
              {(["wife", "husband"] as const).filter(who => who === "wife" || liquidBalances.husband > 0).map(who => (
                <span key={who} className="flex flex-wrap items-baseline gap-x-2 text-lg font-black text-emerald-900">
                  {money(liquidBalances[who], currencies[who])}
                  <span className="text-xs font-bold text-emerald-700">{who === "wife" ? wifeName : husbandName}</span>
                </span>
              ))}
            </div>
            <span className="text-[11px] whitespace-nowrap font-bold px-2.5 py-1 rounded-full bg-white text-emerald-700 shadow-2xs border border-emerald-100">
              {pendingBills.length} {pendingBills.length === 1 ? "bill" : "bills"} to pay
            </span>
          </div>
        </section>

        {/* 8. Virtual Dates & Activities Widget (when in LDR or relaxing) */}
        <section className="glass-panel rounded-3xl p-5 border border-line shadow-sm flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-brand-500/10 text-brand-600">
                <Gamepad2 className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-black text-ink dark:text-zinc-200">
                <span className="font-black">Play together</span>
              </h3>
            </div>
          </div>
          
          <div className="grid grid-cols-4 gap-2">
            <a href="https://skribbl.io" target="_blank" rel="noreferrer" className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white/95 border border-line hover:border-purple-300 transition-all active:scale-95 group shadow-2xs">
              <span className="text-xl mb-0.5 group-hover:scale-110 transition-transform">🎨</span>
              <span className="text-[11px] font-black text-ink">Draw</span>
            </a>
            
            <a href="https://www.chess.com/play/online/friends" target="_blank" rel="noreferrer" className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white/95 border border-line hover:border-purple-300 transition-all active:scale-95 group shadow-2xs">
              <span className="text-xl mb-0.5 group-hover:scale-110 transition-transform">♟️</span>
              <span className="text-[11px] font-black text-ink">Chess</span>
            </a>

            <a href="https://playingcards.io/" target="_blank" rel="noreferrer" className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white/95 border border-line hover:border-purple-300 transition-all active:scale-95 group shadow-2xs">
              <span className="text-xl mb-0.5 group-hover:scale-110 transition-transform">🃏</span>
              <span className="text-[11px] font-black text-ink">Cards</span>
            </a>

            <a href="https://codenames.game/" target="_blank" rel="noreferrer" className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white/95 border border-line hover:border-purple-300 transition-all active:scale-95 group shadow-2xs">
              <span className="text-xl mb-0.5 group-hover:scale-110 transition-transform">🕵️</span>
              <span className="text-[11px] font-black text-ink">Words</span>
            </a>
          </div>
        </section>

      </main>

      <EntryAnimation />
    </div>
  );
}
