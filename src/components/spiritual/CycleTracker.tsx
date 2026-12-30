"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useGlobal } from "@/context/GlobalContext";
import { calculateCyclePhases, CyclePhaseInfo } from "@/lib/cycle-calculator";
import { format } from "date-fns";
import { Moon as MoonIcon, Sparkles as SparklesIcon, X as XIcon, Heart as HeartIcon, Flower2 as Flower2Icon } from "lucide-react";
import CycleCard from "@/components/health/cycle-card";

export default function CycleTracker() {
  const { activeUser, wifeName, periodActive, periodStartDate, periodCycles, cycleSettings, sharePeriodStatus, sendCareNote } = useGlobal();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [confirmToast, setConfirmToast] = useState<string | null>(null);
  const [showHusbandCareSheet, setShowHusbandCareSheet] = useState(false);
  const [customCareText, setCustomCareText] = useState("");
  
  const hasLoggedCycles = periodCycles.length > 0;
  // The history is what she can correct, so it decides once a period has ended
  const latestStart = periodCycles.map(c => c.startDate).sort().at(-1);
  const activeOrLatestStart = periodActive ? periodStartDate || latestStart : latestStart || periodStartDate;

  // Calculate full cycle phase and ovulation info
  const cycleInfo: CyclePhaseInfo | null = calculateCyclePhases({
    startDateStr: activeOrLatestStart,
    periodActive,
    cycleLength: cycleSettings?.cycleLength || 28,
    lutealLength: cycleSettings?.lutealLength || 14,
    currentDate: new Date()
  });

  // Cycle Day & Stats
  const currentCycleDay = cycleInfo?.cycleDay || 1;

  const handleDispatchCareNote = (text: string) => {
    sendCareNote(text);
    setShowHusbandCareSheet(false);
    setCustomCareText("");
    setConfirmToast(`Care note sent to ${wifeName}! 🤍`);
    setTimeout(() => setConfirmToast(null), 3500);
  };

  // ==========================================
  // 1. HUSBAND VIEW (Scoped Insights, Ovulation Awareness & Care)
  // ==========================================
  if (activeUser === "HUSBAND") {
    if (!sharePeriodStatus) {
      return null;
    }

    const isFertileNow = cycleInfo?.phase === "FERTILE_WINDOW" || cycleInfo?.phase === "OVULATION_DAY";

    return (
      <div className={`glass-panel p-5 rounded-3xl transition-all duration-300 flex flex-col gap-3.5 shadow-sm ${
        periodActive 
          ? "border border-rose-300 dark:border-rose-900/60 bg-gradient-to-br from-rose-50 via-pink-50/50 to-white dark:from-rose-950/30 dark:via-zinc-900 dark:to-zinc-900 shadow-md"
          : isFertileNow
          ? "border border-purple-300 dark:border-purple-900/60 bg-gradient-to-br from-purple-50 via-pink-50/30 to-white dark:from-purple-950/30 dark:via-zinc-900 dark:to-zinc-900 shadow-md"
          : "border border-slate-200/60 dark:border-zinc-800 bg-gradient-to-br from-slate-50/50 via-white to-purple-50/20 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-900"
      }`}>
        
        {/* Header with Clear Current State Indicator */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`p-2.5 rounded-2xl shadow-sm ${
              periodActive 
                ? "bg-rose-500 text-white" 
                : isFertileNow
                ? "bg-purple-600 text-white"
                : "bg-purple-500/10 text-purple-600 dark:text-purple-400"
            }`}>
              {periodActive ? (
                <Flower2Icon className="h-5 w-5" />
              ) : isFertileNow ? (
                <SparklesIcon className="h-5 w-5" />
              ) : (
                <MoonIcon className="h-5 w-5" />
              )}
            </div>
            <div className="flex flex-col">
              <span className={`text-[11px] font-black uppercase tracking-wider ${
                periodActive 
                  ? "text-rose-500" 
                  : isFertileNow 
                  ? "text-purple-600 dark:text-purple-400" 
                  : "text-slate-500 dark:text-zinc-400"
              }`}>
                {wifeName}&apos;s Cycle &amp; Fertility
              </span>
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100">
                {periodActive 
                  ? `🌸 Period Active · Day ${currentCycleDay}` 
                  : cycleInfo 
                  ? `${cycleInfo.phaseTitle} · Day ${currentCycleDay}` 
                  : `${wifeName}'s Cycle Preview`}
              </h4>
            </div>
          </div>

          <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
            periodActive 
              ? "text-rose-600 bg-rose-500/10 border border-rose-200 dark:border-rose-900/40" 
              : isFertileNow
              ? "text-purple-700 bg-purple-500/10 border border-purple-200 dark:border-purple-900/40 font-black"
              : "text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800"
          }`}>
            {periodActive 
              ? "Resting (Exempt)" 
              : cycleInfo 
              ? cycleInfo.fertilityBadge 
              : (hasLoggedCycles ? "Tracking" : "Awaiting data")}
          </span>
        </div>

        {/* Dynamic Contextual Guidance for Husband */}
        <div className="p-3 rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-slate-100 dark:border-zinc-800 flex flex-col gap-1 text-xs">
          <p className="text-[12px] text-slate-600 dark:text-zinc-300 leading-relaxed font-medium">
            {cycleInfo?.husbandAdvice || "Keeping her supported, healthy & loved throughout her cycle ✨"}
          </p>
          
          {/* Quick Upcoming Forecast for Husband */}
          {cycleInfo && !periodActive && (
            <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-500 dark:text-zinc-400 border-t border-slate-100/60 dark:border-zinc-800/60">
              <span>🌟 Next Ovulation: <strong>{cycleInfo.daysUntilOvulation > 0 ? `In ~${cycleInfo.daysUntilOvulation} days (${format(cycleInfo.ovulationDate, "MMM d")})` : "Today"}</strong></span>
              <span>•</span>
              <span>🌸 Next Period: <strong>{cycleInfo.daysUntilNextPeriod > 0 ? `In ~${cycleInfo.daysUntilNextPeriod} days` : "Due soon"}</strong></span>
            </div>
          )}
        </div>

        {/* Care Action Header & Multi-Option Trigger */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
            <HeartIcon className="h-3.5 w-3.5 text-rose-500 fill-rose-500" /> Send attentiveness &amp; care
          </span>
          <button
            onClick={() => setShowHusbandCareSheet(true)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center gap-1.5 ${
              periodActive 
                ? "bg-blush hover:bg-blush-deep text-berry" 
                : "bg-purple-200 hover:bg-purple-300 text-purple-800"
            }`}
          >
            <SparklesIcon className="h-3.5 w-3.5" /> Send Care Note
          </button>
        </div>

        {confirmToast && (
          <span className="text-[11px] font-bold text-center text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 p-2 rounded-xl animate-in fade-in">
            {confirmToast}
          </span>
        )}

        {/* Husband Multi-Option Care Modal */}
        {mounted && showHusbandCareSheet && createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 w-full max-w-sm max-h-[85vh] overflow-y-auto my-auto rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-zinc-800 flex flex-col gap-3.5 animate-in fade-in zoom-in-95 duration-200">
              <div className="sticky -top-5 bg-white dark:bg-zinc-900 pt-1 pb-2.5 z-10 flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 -mx-1 px-1">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Love &amp; Care</span>
                  <h3 className="text-base font-extrabold text-slate-800 dark:text-zinc-100">
                    Send Care Note to {wifeName}
                  </h3>
                </div>
                <button 
                  onClick={() => setShowHusbandCareSheet(false)}
                  className="p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Preset Quick Notes */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => handleDispatchCareNote("Hope you're resting comfortably my love 🤍 Let me know if you need anything!")}
                  className="p-3 rounded-2xl bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900/40 text-left transition-all active:scale-98 flex items-center gap-2.5"
                >
                  <span className="text-lg">💌</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-rose-900 dark:text-rose-200">Send Love Note</span>
                    <span className="text-[11px] text-rose-600 dark:text-rose-400">&ldquo;Hope you&apos;re resting comfortably my love 🤍&rdquo;</span>
                  </div>
                </button>

                <button
                  onClick={() => handleDispatchCareNote("Thinking of you! Drink some warm tea and take it easy today ✨")}
                  className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/30 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900/40 text-left transition-all active:scale-98 flex items-center gap-2.5"
                >
                  <span className="text-lg">🍵</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">Warm Tea &amp; Rest Check-in</span>
                    <span className="text-[11px] text-amber-600 dark:text-amber-400">&ldquo;Drink some warm tea and take it easy ✨&rdquo;</span>
                  </div>
                </button>

                <button
                  onClick={() => handleDispatchCareNote("Would you like me to order you some comfort food or your favorite treats? 🍓🍫")}
                  className="p-3 rounded-2xl bg-purple-50 hover:bg-purple-100/80 dark:bg-purple-950/30 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-900/40 text-left transition-all active:scale-98 flex items-center gap-2.5"
                >
                  <span className="text-lg">🍫</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-purple-900 dark:text-purple-200">Offer Comfort Food / Treats</span>
                    <span className="text-[11px] text-purple-600 dark:text-purple-400">&ldquo;Would you like me to order your favorite treats? 🍓&rdquo;</span>
                  </div>
                </button>

                <button
                  onClick={() => handleDispatchCareNote("Stay healthy, hydrated & rest well my love 💧🤍 Thinking of you!")}
                  className="p-3 rounded-2xl bg-blue-50 hover:bg-blue-100/80 dark:bg-blue-950/30 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-900/40 text-left transition-all active:scale-98 flex items-center gap-2.5"
                >
                  <span className="text-lg">💧</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-blue-900 dark:text-blue-200">Stay Hydrated Reminder</span>
                    <span className="text-[11px] text-blue-600 dark:text-blue-400">&ldquo;Stay healthy, hydrated &amp; rest well 💧🤍&rdquo;</span>
                  </div>
                </button>
              </div>

              {/* Custom Note Input */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-100 dark:border-zinc-800">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Or write a custom message</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customCareText}
                    onChange={(e) => setCustomCareText(e.target.value)}
                    placeholder="e.g. Taking care of dinner tonight 🤍"
                    className="flex-1 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                  <button
                    disabled={!customCareText.trim()}
                    onClick={() => handleDispatchCareNote(customCareText.trim())}
                    className="px-3.5 py-2 rounded-xl bg-candy hover:bg-candy-deep disabled:opacity-40 text-cocoa font-bold text-xs transition-all active:scale-95"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    );
  }

  return <CycleCard info={cycleInfo} />;
}
