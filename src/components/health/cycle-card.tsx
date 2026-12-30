"use client";

import { useCallback, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useGlobal } from "@/context/GlobalContext";
import { CyclePhaseInfo } from "@/lib/cycle-calculator";
import { FLOWS, Forecast, MOODS, SYMPTOMS, doctorReport, nameIn, patterns, periodDays, ramadanDays, worthAsking } from "@/lib/cycle";
import { cn } from "@/lib/utils";
import Sheet from "@/components/sheet";
import CycleCalendar from "./cycle-calendar";
import { CheckInSheet, FLUIDS, LengthSheet, Moment, PeriodSheet, TESTS, momentNow, momentOf } from "./cycle-sheets";

type Open = "start" | "end" | "past" | "length" | "report" | { checkIn: string } | { edit: string };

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
export default function CycleCard({ forecast }: { forecast: Forecast }) {
  const { info, learned } = forecast;
  const {
    husbandName, wifeName, fastsAdjust, setFastsAdjust, periodActive, periodStartDate, periodCycles, cycleSettings, setCycleSettings, ovulationLogs, logDailyFertility, deleteDailyFertility,
    markPeriodStart, markPeriodEnd, updatePeriodCycle, deletePeriodCycle, addPastPeriodCycle, sharePeriodStatus, setSharePeriodStatus, globalSelectedDate,
  } = useGlobal();
  const [shared, setShared] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const today = format(new Date(), "yyyy-MM-dd");
  const day = globalSelectedDate || today, log = ovulationLogs[day];
  const { cycleLength, periodDuration, lutealLength } = forecast.settings;
  // The days when PMS usually shows
  const before = !periodActive && info?.phase === "LUTEAL" && info.daysUntilNextPeriod <= 5;
  const [emoji, phase] = before ? ["🧸", "Before your period"] : PHASES[info?.phase ?? "UNKNOWN"];
  const last = periodCycles[0];
  const justEnded = !periodActive && !!last?.endDate && isToday(parseISO(last.endDate));
  const checking = open && typeof open === "object" && "checkIn" in open ? open.checkIn : null;
  const editing = open && typeof open === "object" && "edit" in open ? periodCycles.find(c => c.id === open.edit) : undefined;
  const save = (action: () => void) => { action(); close(); };

  const next = info ? [
    ...(!periodActive && info.daysUntilOvulation >= 0 ? [
      ["✨", "Fertile days", `${format(info.fertileWindowStart, "d MMM")} to ${format(info.fertileWindowEnd, "d MMM")}`, ""],
      ["🌟", "Ovulation", format(info.ovulationDate, "d MMM"), inDays(info.daysUntilOvulation)],
    ] : []),
    ["🌸", "Next period", format(info.nextPeriodDate, "d MMM"), `${inDays(info.daysUntilNextPeriod)}${forecast.auto && learned.spread && info.daysUntilNextPeriod > 0 ? `, give or take ${learned.spread} ${learned.spread === 1 ? "day" : "days"}` : ""}`],
  ] : [];
  const ovulationDay = info ? forecast.fromTest ? info.cycleDay + info.daysUntilOvulation : Math.max(1, cycleLength - lutealLength) + 1 : 0;
  const found = patterns(periodCycles, ovulationLogs), asks = worthAsking(periodCycles, ovulationLogs, periodActive);
  const recent = learned.cycles.slice(-6), longest = Math.max(...recent.map(c => c.length));
  const fasts = Math.max(0, ramadanDays(periodCycles) + fastsAdjust);
  const report = open === "report" ? doctorReport(wifeName, periodCycles, ovulationLogs, forecast, periodActive) : "";
  const share = () => {
    if (navigator.share) return navigator.share({ text: report }).catch(() => {});
    navigator.clipboard.writeText(report).then(() => setShared("Copied"), () => setShared("Couldn't copy. Please try again."));
  };
  const logged = log ? [
    nameIn(MOODS, log.mood), log.flow && `Bleeding: ${nameIn(FLOWS, log.flow)!.toLowerCase()}`, ...(log.symptoms ?? []).map(s => nameIn(SYMPTOMS, s) ?? s),
    nameIn(TESTS, log.lhTest) && `Test: ${nameIn(TESTS, log.lhTest)}`, nameIn(FLUIDS, log.cervicalMucus) && `Fluid: ${nameIn(FLUIDS, log.cervicalMucus)}`,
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
        {justEnded && <p className="text-sm font-semibold">Your period ended today. After ghusl, your prayers start again 🤍</p>}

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
        {info && <p className="text-center text-xs font-semibold text-muted-ink">These dates are estimates. Please don&apos;t use them to avoid pregnancy.</p>}
      </section>

      <button onClick={() => setOpen({ checkIn: day })} className="glass-panel flex items-center justify-between gap-3 rounded-3xl border border-line p-5 text-left shadow-sm active:scale-[0.98]">
        <span className="min-w-0">
          <span className="block text-sm font-black">{day === today ? "How do you feel today?" : `How you felt on ${format(parseISO(day), "d MMM")}`}</span>
          <span className="block break-words text-xs font-semibold text-muted-ink">{logged.length ? logged.join(" · ") : "Tap to add cramps, mood or notes"}</span>
        </span>
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-candy text-cocoa">{logged.length ? <ChevronRight className="h-5 w-5" /> : <Plus className="h-5 w-5" />}</span>
      </button>

      {asks.length > 0 && (
        <section className={cn(card, "gap-1.5 border-amber-200 bg-amber-100")}>
          <h3 className="text-sm font-black">Worth asking a doctor</h3>
          {asks.map(text => <p key={text} className="text-sm font-semibold">{text}</p>)}
          <p className="text-xs font-semibold text-muted-ink">It&apos;s often nothing serious, but it&apos;s good to check. If you might be pregnant, take a test.</p>
        </section>
      )}

      <Fold title="📅 Calendar"><CycleCalendar forecast={forecast} onDay={date => setOpen({ checkIn: date })} /></Fold>

      <Fold title="📊 My patterns">
        {recent.length >= 2 ? <>
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
            {([["Usual cycle", learned.cycleLength, "bg-blush text-berry"], ["Usual period", learned.periodLength, "bg-candy text-cocoa"], ["Changes by", longest - Math.min(...recent.map(c => c.length)), "bg-mint text-leaf"]] as const).map(([title, n, color]) => (
              <div key={title} className={cn("rounded-2xl px-1 py-3", color)}><span className="block text-lg font-black leading-tight">{n === null ? "–" : `${n} ${n === 1 ? "day" : "days"}`}</span>{title}</div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            {recent.map(c => (
              <div key={c.start.getTime()} className="flex items-center gap-2 text-xs font-bold">
                <span className="w-12 shrink-0 text-muted-ink">{format(c.start, "d MMM")}</span>
                <span className="min-w-0 flex-1"><span className="block h-5 rounded-full bg-rose-300" style={{ width: `${(c.length / longest) * 100}%` }} /></span>
                <span className="w-14 shrink-0 text-right">{c.length} days</span>
              </div>
            ))}
          </div>
        </> : <p className="text-sm font-semibold text-muted-ink">Add 3 periods to see how your cycle changes.</p>}
        {found.length > 0 ? found.map(text => <p key={text} className="rounded-2xl bg-sunk px-4 py-2.5 text-sm font-semibold">{text}</p>)
          : <p className="text-sm font-semibold text-muted-ink">Add how you feel each day. If something keeps coming back, like headaches before your period, you&apos;ll see it here.</p>}
        {periodCycles.length > 0 && <button onClick={() => { setShared(""); setOpen("report"); }} className="flex min-h-[44px] items-center justify-between border-t border-line pt-2 text-left text-sm font-bold">Report for the doctor<ChevronRight className="h-4 w-4 text-muted-ink" /></button>}
      </Fold>

      <Fold title={`🤲 Fasts to make up${fasts ? ` · ${fasts}` : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <button aria-label="One less fast" disabled={!fasts} onClick={() => setFastsAdjust(fastsAdjust - 1)} className="h-12 w-12 rounded-full bg-sunk text-2xl font-black disabled:opacity-40">−</button>
          <span className="text-center text-3xl font-black">{fasts}<span className="block text-xs font-semibold text-muted-ink">{fasts === 1 ? "fast left" : "fasts left"}</span></span>
          <button aria-label="One more fast" onClick={() => setFastsAdjust(fastsAdjust + 1)} className="h-12 w-12 rounded-full bg-sunk text-2xl font-black">+</button>
        </div>
        <button disabled={!fasts} onClick={() => setFastsAdjust(fastsAdjust - 1)} className="rounded-2xl bg-mint py-3 text-sm font-black text-leaf active:scale-95 disabled:opacity-40">I made one up today</button>
        <p className="text-xs font-semibold text-muted-ink">Period days in Ramadan are added by themselves. The start of Ramadan can differ by a day, so correct the number if you need to.</p>
      </Fold>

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
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-ink">{periodDays(cycle) ? `${periodDays(cycle)} ${periodDays(cycle) === 1 ? "day" : "days"}` : ""}<ChevronRight className="h-4 w-4" /></span>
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
      {open === "length" && <LengthSheet settings={cycleSettings} learned={learned.cycleLength} onClose={close} onSave={s => save(() => setCycleSettings(s))} />}
      {checking && (
        <CheckInSheet key={checking} title={checking === today ? "How do you feel today?" : format(parseISO(checking), "EEEE d MMMM")} log={ovulationLogs[checking]} onClose={close}
          onSave={l => save(() => logDailyFertility(checking, { date: checking, ...l }))} onDelete={ovulationLogs[checking] && (() => save(() => deleteDailyFertility(checking)))} />
      )}
      {open === "report" && (
        <Sheet title="Report for the doctor" onClose={close}>
          <p className="whitespace-pre-wrap rounded-2xl bg-sunk p-4 text-sm font-semibold">{report}</p>
          <p className="text-xs font-semibold text-muted-ink">Your private notes and intimacy are never included.</p>
          <button onClick={share} className="rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white active:scale-95">Share</button>
          {shared && <p role="status" className="text-center text-sm font-bold">{shared}</p>}
        </Sheet>
      )}
    </>
  );
}
