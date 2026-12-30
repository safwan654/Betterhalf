"use client";

import { useCallback, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useGlobal } from "@/context/GlobalContext";
import { CyclePhaseInfo } from "@/lib/cycle-calculator";
import { cn } from "@/lib/utils";
import { CheckInSheet, FLUIDS, LengthSheet, Moment, PeriodSheet, SYMPTOMS, TESTS, momentNow, momentOf } from "./cycle-sheets";

type Open = "start" | "end" | "past" | "length" | "checkIn" | { edit: string };

const PHASES: Record<CyclePhaseInfo["phase"], [string, string]> = {
  MENSTRUAL: ["🌸", "Period days"], FOLLICULAR: ["🌿", "Clean days"], FERTILE_WINDOW: ["✨", "Fertile days"],
  OVULATION_DAY: ["🌟", "Ovulation day"], LUTEAL: ["🌙", "After ovulation"], LATE_LUTEAL: ["⏳", "Period is due"], UNKNOWN: ["🌿", "Your cycle"],
};
const inDays = (days: number) => (days === 0 ? "today" : days === 1 ? "tomorrow" : days > 1 ? `in ${days} days` : `${-days} ${days === -1 ? "day" : "days"} late`);
const card = "glass-panel flex flex-col gap-4 rounded-3xl border border-line p-5 shadow-sm";
const saved = ({ date, time }: Moment, end = false) => `${date}T${time ? `${time}:00` : end ? "23:59:59" : "00:00:00"}`;

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group glass-panel rounded-3xl border border-line px-5 shadow-sm">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between text-sm font-black [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown className="h-5 w-5 text-muted-ink transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-3 pb-5">{children}</div>
    </details>
  );
}

/** Her own cycle page: what is happening, what comes next, and one button */
export default function CycleCard({ info }: { info: CyclePhaseInfo | null }) {
  const {
    husbandName, periodActive, periodStartDate, periodCycles, cycleSettings, setCycleSettings, ovulationLogs, logDailyFertility, deleteDailyFertility,
    markPeriodStart, markPeriodEnd, updatePeriodCycle, deletePeriodCycle, addPastPeriodCycle, sharePeriodStatus, setSharePeriodStatus, globalSelectedDate,
  } = useGlobal();
  const [open, setOpen] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const today = format(new Date(), "yyyy-MM-dd");
  const day = globalSelectedDate || today, log = ovulationLogs[day];
  const { cycleLength, periodDuration } = cycleSettings;
  const [emoji, phase] = periodActive ? PHASES.MENSTRUAL : PHASES[info?.phase ?? "UNKNOWN"];
  const editing = open && typeof open === "object" ? periodCycles.find(c => c.id === open.edit) : undefined;
  const save = (action: () => void) => { action(); close(); };

  const next = info ? [
    ...(!periodActive && info.daysUntilOvulation >= 0 ? [
      ["✨", "Fertile days", `${format(info.fertileWindowStart, "d MMM")} to ${format(info.fertileWindowEnd, "d MMM")}`, ""],
      ["🌟", "Ovulation", format(info.ovulationDate, "d MMM"), inDays(info.daysUntilOvulation)],
    ] : []),
    ["🌸", "Next period", format(info.nextPeriodDate, "d MMM"), inDays(info.daysUntilNextPeriod)],
  ] : [];
  const ovulationDay = info ? Math.max(1, cycleLength - cycleSettings.lutealLength) + 1 : 0;
  const name = (list: [string, string][], key?: string) => list.find(([k]) => k === key)?.[1];
  const logged = log ? [
    ...(log.symptoms ?? []).map(s => name(SYMPTOMS, s) ?? s),
    name(TESTS, log.lhTest) && `Test: ${name(TESTS, log.lhTest)}`, name(FLUIDS, log.cervicalMucus) && `Fluid: ${name(FLUIDS, log.cervicalMucus)}`,
    log.bbt && `${log.bbt}°`, log.intimacy && "💗", log.notes,
  ].filter(Boolean) : [];

  return (
    <>
      <section className={cn(card, periodActive && "border-rose-200 bg-rose-100")}>
        <div className="flex items-center gap-3">
          <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">{emoji}</span>
          <div className="min-w-0">
            <h3 className="text-xl font-black leading-tight">{phase}</h3>
            <p className="text-sm font-semibold text-muted-ink">
              {!info ? "Add your last period to begin" : info.cycleDay > cycleLength ? `Day ${info.cycleDay}` : `Day ${info.cycleDay} of ${cycleLength}`}
            </p>
          </div>
        </div>

        {info && (
          <div className="flex flex-col gap-2">
            <div role="img" aria-label={`Day ${info.cycleDay} of ${cycleLength}`} className="flex items-center gap-[2px]">
              {Array.from({ length: cycleLength }, (_, i) => i + 1).map(d => (
                <span key={d} className={cn(
                  "min-w-0 flex-1 rounded-full",
                  d === Math.min(info.cycleDay, cycleLength) ? "h-7 ring-2 ring-ink" : "h-4",
                  d <= periodDuration ? "bg-rose-300" : d === ovulationDay ? "bg-amber-300" : d >= ovulationDay - 5 && d < ovulationDay ? "bg-purple-300" : "bg-line",
                )} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted-ink">
              {[["bg-rose-300", "Period"], ["bg-purple-300", "Fertile"], ["bg-amber-300", "Ovulation"]].map(([color, text]) => (
                <span key={text} className="flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded-full", color)} />{text}</span>
              ))}
            </div>
          </div>
        )}

        {periodActive && <p className="text-sm font-semibold">Your prayers are marked as excused, and your streak is safe 🤍</p>}

        {next.length > 0 && (
          <dl className="flex flex-col divide-y divide-line">
            {next.map(([icon, title, date, when]) => (
              <div key={title} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden>{icon}</span>{title}</dt>
                <dd className="text-right text-sm font-black">{date}{when && <span className="block text-xs font-semibold text-muted-ink">{when}</span>}</dd>
              </div>
            ))}
          </dl>
        )}

        <button onClick={() => setOpen(periodActive ? "end" : "start")} className="rounded-2xl bg-blush py-3.5 text-base font-black text-berry transition-transform active:scale-95">
          {periodActive ? "My period ended" : "My period started"}
        </button>
        {info && <p className="text-center text-xs font-semibold text-muted-ink">Dates are estimates from your own dates.</p>}
      </section>

      <button onClick={() => setOpen("checkIn")} className="glass-panel flex items-center justify-between gap-3 rounded-3xl border border-line p-5 text-left shadow-sm active:scale-[0.98]">
        <span className="min-w-0">
          <span className="block text-sm font-black">{day === today ? "How do you feel today?" : `How you felt on ${format(parseISO(day), "d MMM")}`}</span>
          <span className="block break-words text-xs font-semibold text-muted-ink">{logged.length ? logged.join(" · ") : "Tap to add cramps, mood or notes"}</span>
        </span>
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-candy text-cocoa">{logged.length ? <ChevronRight className="h-5 w-5" /> : <Plus className="h-5 w-5" />}</span>
      </button>

      {info && (
        <Fold title="💡 Tips for these days">
          {([["Body", info.tips.physical], ["Food", info.tips.nutrition], ["Worship", info.tips.spiritual]] as const).map(([title, tip]) => (
            <p key={title} className="text-sm font-semibold text-muted-ink"><span className="block font-black text-ink">{title}</span>{tip}</p>
          ))}
        </Fold>
      )}

      <Fold title="📅 Past periods and settings">
        {periodCycles.map(cycle => (
          <button key={cycle.id} onClick={() => setOpen({ edit: cycle.id })} className="flex min-h-[44px] items-center justify-between gap-3 rounded-2xl bg-sunk px-4 py-2.5 text-left text-sm font-bold">
            <span>{format(parseISO(cycle.startDate), "d MMM")} to {cycle.endDate ? format(parseISO(cycle.endDate), "d MMM yyyy") : "now"}</span>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-ink">{cycle.durationDays ? `${cycle.durationDays} ${cycle.durationDays === 1 ? "day" : "days"}` : ""}<ChevronRight className="h-4 w-4" /></span>
          </button>
        ))}
        <button onClick={() => setOpen("past")} className="flex min-h-[44px] items-center gap-2 text-sm font-bold text-brand-700"><Plus className="h-4 w-4" /> Add a past period</button>
        <button onClick={() => setOpen("length")} className="flex min-h-[44px] items-center justify-between border-t border-line pt-2 text-left text-sm font-bold">Cycle length<span className="flex items-center gap-1 text-xs text-muted-ink">{cycleLength} days<ChevronRight className="h-4 w-4" /></span></button>
        <label className="flex min-h-[44px] items-center justify-between gap-3 text-sm font-bold">Share with {husbandName}<input type="checkbox" checked={sharePeriodStatus} onChange={e => setSharePeriodStatus(e.target.checked)} className="h-6 w-6 accent-rose-500" /></label>
      </Fold>

      {open === "start" && <PeriodSheet title="My period started" button="Save" from={momentNow()} onClose={close} onSave={s => save(() => markPeriodStart(s.date, s.time || undefined))} />}
      {open === "end" && <PeriodSheet title="My period ended" button="Save" to={momentNow()} after={periodStartDate ?? undefined} onClose={close} onSave={(_, e) => save(() => markPeriodEnd(e.date, e.time || undefined))} />}
      {open === "past" && (
        <PeriodSheet title="Add a past period" button="Save" from={{ date: "", time: "" }} to={{ date: "", time: "" }} onClose={close}
          onSave={(s, e) => save(() => addPastPeriodCycle({ startDate: saved(s), startTime: s.time || undefined, endDate: saved(e, true), endTime: e.time || undefined }))} />
      )}
      {editing && (
        <PeriodSheet
          title="Fix these dates" button="Save" onClose={close}
          from={momentOf(editing.startDate, editing.startTime)} to={editing.endDate ? momentOf(editing.endDate, editing.endTime) : undefined}
          onSave={(s, e) => save(() => updatePeriodCycle(editing.id, { startDate: saved(s), startTime: s.time || undefined, ...(editing.endDate && { endDate: saved(e, true), endTime: e.time || undefined }) }))}
          onDelete={() => save(() => deletePeriodCycle(editing.id))}
        />
      )}
      {open === "length" && <LengthSheet settings={cycleSettings} onClose={close} onSave={s => save(() => setCycleSettings(s))} />}
      {open === "checkIn" && (
        <CheckInSheet title={day === today ? "How do you feel today?" : format(parseISO(day), "EEEE d MMMM")} log={log} onClose={close}
          onSave={l => save(() => logDailyFertility(day, { date: day, ...l }))} onDelete={log && (() => save(() => deleteDailyFertility(day)))} />
      )}
    </>
  );
}
