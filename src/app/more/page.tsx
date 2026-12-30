"use client";

import { useRef } from "react";
import Header from "@/components/layout/header";
import { ShoppingCart, Dumbbell, ShieldAlert, PhoneCall, ChevronRight, CheckSquare, Activity, BookHeart, Wallet, Scissors } from "lucide-react";
import Link from "next/link";
import { money } from "@/lib/money";
import { STUDIO_NAME } from "@/lib/studio";
import { useGlobal } from "@/context/GlobalContext";

export default function MoreIndex() {
  const { 
    pantryItems, 
    workoutsByDate, 
    nutritionByDate, 
    callsByDate, 
    vaultRecords, 
    tasks, 
    globalSelectedDate, 
    journalEntries,
    liquidBalances,
    currencies,
    activeUser,
    studioOn,
    turnOnStudio
  } = useGlobal();

  // Tapping the heading five times shows the studio, for this home only
  const taps = useRef(0);
  const tapHeading = () => {
    if (!studioOn && ++taps.current === 5) turnOnStudio();
  };

  const currentWorkouts = workoutsByDate[globalSelectedDate] || [];
  const currentNutrition = nutritionByDate[globalSelectedDate] || { husband: { protein: 0, proteinGoal: 150 }, wife: { protein: 0, proteinGoal: 100 } };
  
  const hPercent = (currentNutrition.husband.protein / currentNutrition.husband.proteinGoal) * 100;
  const wPercent = (currentNutrition.wife.protein / currentNutrition.wife.proteinGoal) * 100;
  const avgFitness = Math.round((hPercent + wPercent) / 2) || 0;
  
  const currentCalls = callsByDate[globalSelectedDate] || [];
  const dueCalls = currentCalls.filter(c => c.status === "Due").length;
  const activeCalls = currentCalls.length;
  
  const uncheckedPantry = pantryItems.filter(i => !i.checked).length;
  const activeTasks = tasks.filter(t => !t.completed);
  const highPriorityActive = activeTasks.filter(t => t.urgency === "HIGH").length;
  const taskStatus = 
    activeTasks.length === 0 
      ? (tasks.length > 0 ? "All completed ✅" : "0 active tasks")
      : highPriorityActive > 0 
        ? `${highPriorityActive} high priority` 
        : `${activeTasks.length} active ${activeTasks.length === 1 ? "task" : "tasks"}`;

  const totalDiaries = Object.keys(journalEntries || {}).length;

  const modules = [
    {
      id: "finance",
      title: "Our Money",
      desc: "Money sent, spending, balances & bills.",
      status: `${money(liquidBalances.wife, currencies.wife)} left`,
      icon: Wallet,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      tagColor: "text-emerald-600 bg-emerald-50 border-emerald-200",
      href: "/finance"
    },
    {
      id: "studio",
      title: STUDIO_NAME,
      desc: "Craft orders, work timer, supplies & customers.",
      status: activeUser === "WIFE" ? "Your workspace" : "View only",
      icon: Scissors,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      tagColor: "text-rose-600 bg-rose-50 border-rose-200",
      href: "/more/studio"
    },
    {
      id: "journal",
      title: "Shared Journal for Two 🍒",
      desc: "Daily mood avatars, private diary notes & lock-reveal entries.",
      status: `${totalDiaries} memories logged`,
      icon: BookHeart,
      color: "text-brand-500",
      bg: "bg-brand-500/10",
      tagColor: "text-brand-600 bg-brand-50 border-brand-200",
      href: "/journal"
    },
    {
      id: "tasks",
      title: "Shared Tasks & Chores",
      desc: "Track daily tasks, priorities and home chores.",
      status: taskStatus,
      icon: CheckSquare,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      tagColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20",
      href: "/tasks"
    },
    {
      id: "pantry",
      title: "Pantry & Grocery Sync",
      desc: "Syncs a shared shopping list.",
      status: `${uncheckedPantry} items left`,
      icon: ShoppingCart,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      tagColor: "text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/20",
      href: "/more/pantry"
    },
    {
      id: "fitness",
      title: "Fitness & Health Hub",
      desc: "Track workouts, protein targets, and cycle care.",
      status: `${currentWorkouts.length} workouts, ${avgFitness}% protein`,
      icon: Activity,
      color: "text-brand-500",
      bg: "bg-brand-500/10",
      tagColor: "text-brand-600 bg-brand-50 dark:bg-brand-500/10 dark:text-brand-400 border-brand-200 dark:border-brand-500/20",
      href: "/health"
    },
    {
      id: "network",
      title: "Family & Network Log",
      desc: "Reminder calendar for important parent outreach.",
      status: dueCalls > 0 ? `${dueCalls} calls due` : `${activeCalls} scheduled`,
      icon: PhoneCall,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      tagColor: "text-blue-600 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-400 border-blue-200 dark:border-blue-500/20",
      href: "/more/network"
    },
    {
      id: "vault",
      title: "Secure Vault Index",
      desc: "Lookup cabinet locations for physical contracts/IDs.",
      status: `${vaultRecords.length} records indexed`,
      icon: ShieldAlert,
      color: "text-slate-700 dark:text-slate-300",
      bg: "bg-slate-800/10 dark:bg-slate-700/20",
      tagColor: "text-slate-600 bg-slate-100 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700",
      href: "/more/vault"
    },
  ];

  return (
    <div className="min-h-screen pb-36 text-ink dark:text-zinc-100 transition-colors duration-300">
      <Header />
      
      <main className="mx-auto max-w-md px-4 pt-4 flex flex-col gap-5">
        
        <div className="flex flex-col">
          <span className="text-[11px] font-black uppercase tracking-wider text-brand-500">
            Everything else
          </span>
          <h2 onClick={tapHeading} className="select-none text-lg font-black text-ink dark:text-zinc-100">
            <span className="font-black">More for your home</span>
          </h2>
        </div>

        <section className="flex flex-col gap-3">
          {modules.filter(mod => mod.id !== "studio" || studioOn).map(mod => (
            <Link key={mod.id} href={mod.href} className="group relative glass-panel rounded-3xl p-4.5 shadow-sm border border-line dark:border-zinc-850 flex items-center justify-between overflow-hidden transition-all hover:border-brand-300 dark:hover:border-zinc-700 hover:shadow-md active:scale-98">

              <div className="flex items-start gap-3.5">
                <div className={`p-3 rounded-2xl ${mod.bg} ${mod.color} shrink-0`}>
                  <mod.icon className="h-5 w-5" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-xs font-black text-ink dark:text-zinc-200 group-hover:text-brand-600 transition-colors">{mod.title}</h3>
                  <p className="text-[11px] font-semibold text-muted-ink dark:text-zinc-500 line-clamp-1">{mod.desc}</p>
                  
                  <span className={`self-start mt-1 text-[11px] font-black px-2.5 py-0.5 rounded-full border ${mod.tagColor}`}>
                    {mod.status}
                  </span>
                </div>
              </div>

              <div className="flex-shrink-0 text-slate-300 group-hover:text-brand-500 transition-colors">
                <ChevronRight className="h-5 w-5" />
              </div>
            </Link>
          ))}
        </section>

      </main>
    </div>
  );
}
