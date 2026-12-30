"use client";

import { useState } from "react";
import { format } from "date-fns";
import type { CycleSettings, OvulationLog } from "@/context/GlobalContext";
import Sheet, { field, label } from "@/components/sheet";
import { DeleteButton, primary } from "@/components/studio/parts";
import { FLOWS, MOODS, SYMPTOMS } from "@/lib/cycle";
import { cn } from "@/lib/utils";

const dateField = cn(field, "h-[50px] appearance-none");
export const chip = (on: boolean) => cn("min-h-[40px] rounded-full border px-3.5 text-sm font-bold", on ? "border-transparent bg-blush text-berry" : "border-line bg-sunk text-muted-ink");

export interface Moment { date: string; time: string; }
/** A saved "2026-12-12T09:30:00" as the two boxes she fills in */
export function momentOf(saved: string, time?: string): Moment {
  const clock = saved.slice(11, 16);
  // Whole days are saved as 00:00 to 23:59, which isn't a time she chose
  return { date: saved.slice(0, 10), time: time ?? (clock === "00:00" || clock === "23:59" ? "" : clock) };
}
export const momentNow = (): Moment => ({ date: format(new Date(), "yyyy-MM-dd"), time: format(new Date(), "HH:mm") });

function MomentInput({ name, value, onChange }: { name: string; value: Moment; onChange: (value: Moment) => void }) {
  return (
    <div className="grid grid-cols-[3fr_2fr] gap-3">
      <label className={label}>{name}<input type="date" required value={value.date} max={format(new Date(), "yyyy-MM-dd")} onChange={e => onChange({ ...value, date: e.target.value })} className={dateField} /></label>
      <label className={label}>Time (optional)<input type="time" value={value.time} onChange={e => onChange({ ...value, time: e.target.value })} className={dateField} /></label>
    </div>
  );
}

/** Start, end or both: the sheet asks only for what it is given */
export function PeriodSheet({ title, button, from, to, after, onSave, onDelete, onClose }: {
  title: string; button: string; from?: Moment; to?: Moment; after?: string;
  onSave: (from: Moment, to: Moment) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [start, setStart] = useState(from ?? { date: "", time: "" });
  const [end, setEnd] = useState(to ?? { date: "", time: "" });
  const today = format(new Date(), "yyyy-MM-dd");
  const startAt = from ? `${start.date}T${start.time || "00:00"}` : (after ?? "").slice(0, 16);
  const endAt = `${end.date}T${end.time || "23:59"}`;
  const problem = (from && start.date > today) || (to && end.date > today) ? "That date is in the future."
    : to && end.date && endAt < startAt ? "The end must be after the start." : "";
  const ready = !problem && (!from || !!start.date) && (!to || !!end.date);
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (ready) onSave(start, end); }}>
        {from && <MomentInput name="Started" value={start} onChange={setStart} />}
        {to && <MomentInput name="Ended" value={end} onChange={setEnd} />}
        {problem && <p role="alert" className="text-xs font-bold text-rose-600">{problem}</p>}
        <button disabled={!ready} className={primary}>{button}</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

const LENGTHS: ["cycleLength" | "periodDuration" | "lutealLength", string, number, number][] = [
  ["cycleLength", "Days from one period to the next", 21, 40],
  ["periodDuration", "Days a period lasts", 3, 10],
  ["lutealLength", "Days from ovulation to next period", 10, 16],
];

export function LengthSheet({ settings, learned, onSave, onClose }: { settings: CycleSettings; learned: number | null; onSave: (settings: CycleSettings) => void; onClose: () => void }) {
  const [values, setValues] = useState(settings);
  const auto = values.auto !== false;
  return (
    <Sheet title="Cycle length" onClose={onClose}>
      <form className="flex flex-col gap-5" onSubmit={e => { e.preventDefault(); onSave(values); }}>
        <label className="flex min-h-[44px] items-center justify-between gap-3 text-sm font-bold">
          Work it out from my periods
          <input type="checkbox" checked={auto} onChange={e => setValues({ ...values, auto: e.target.checked })} className="h-6 w-6 shrink-0 accent-rose-500" />
        </label>
        {auto && <p className="text-xs font-semibold text-muted-ink">{learned ? `Your periods come about ${learned} days apart, so your dates use that.` : "This starts once you have added 3 periods. Until then your dates use these:"}</p>}
        {LENGTHS.filter(([key]) => !auto || !learned || key === "lutealLength").map(([key, name, min, max]) => (
          <label key={key} className="flex flex-col gap-2 text-sm font-bold">
            <span className="flex justify-between gap-3">{name}<span className="shrink-0 font-black">{values[key]} days</span></span>
            <input type="range" min={min} max={max} value={values[key]} onChange={e => setValues({ ...values, [key]: Number(e.target.value) })} className="h-8 w-full cursor-pointer accent-rose-500" />
          </label>
        ))}
        <p className="text-xs font-semibold text-muted-ink">If you&apos;re not sure about the last one, leave it at 14.</p>
        <button className={primary}>Save</button>
      </form>
    </Sheet>
  );
}

export const TESTS: [NonNullable<OvulationLog["lhTest"]>, string][] = [["LOW", "Low"], ["HIGH", "High"], ["PEAK", "Peak"]];
export const FLUIDS: [NonNullable<OvulationLog["cervicalMucus"]>, string][] = [["DRY", "Dry"], ["STICKY", "Sticky"], ["CREAMY", "Creamy"], ["WATERY", "Watery"], ["EGG_WHITE", "Egg white"]];

export function CheckInSheet({ title, log, onSave, onDelete, onClose }: {
  title: string; log?: OvulationLog; onSave: (log: Partial<OvulationLog>) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [symptoms, setSymptoms] = useState(log?.symptoms ?? []);
  const [flow, setFlow] = useState(log?.flow);
  const [mood, setMood] = useState(log?.mood);
  const [notes, setNotes] = useState(log?.notes ?? "");
  const [lhTest, setLhTest] = useState(log?.lhTest ?? "NOT_TESTED");
  const [cervicalMucus, setMucus] = useState(log?.cervicalMucus);
  const [bbt, setBbt] = useState(log?.bbt ?? "");
  const [intimacy, setIntimacy] = useState(!!log?.intimacy);
  const empty = !symptoms.length && !flow && !mood && !notes.trim() && lhTest === "NOT_TESTED" && !cervicalMucus && !bbt.trim() && !intimacy;
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (!empty) onSave({ symptoms, flow, mood, notes: notes.trim() || undefined, lhTest, cervicalMucus, bbt: bbt.trim() || undefined, intimacy }); }}>
        <fieldset><legend className="mb-1.5 text-xs font-bold text-muted-ink">Mood</legend>
          <div className="flex flex-wrap gap-2">{MOODS.map(([key, name]) => <button key={key} type="button" aria-pressed={mood === key} onClick={() => setMood(mood === key ? undefined : key)} className={chip(mood === key)}>{name}</button>)}</div>
        </fieldset>
        <fieldset><legend className="mb-1.5 text-xs font-bold text-muted-ink">Bleeding</legend>
          <div className="flex flex-wrap gap-2">{FLOWS.map(([key, name]) => <button key={key} type="button" aria-pressed={flow === key} onClick={() => setFlow(flow === key ? undefined : key)} className={chip(flow === key)}>{name}</button>)}</div>
        </fieldset>
        <fieldset><legend className="mb-1.5 text-xs font-bold text-muted-ink">Body</legend><div className="flex flex-wrap gap-2">
          {SYMPTOMS.map(([key, name]) => {
            const on = symptoms.includes(key);
            return <button key={key} type="button" aria-pressed={on} onClick={() => setSymptoms(on ? symptoms.filter(s => s !== key) : [...symptoms, key])} className={chip(on)}>{name}</button>;
          })}
        </div></fieldset>
        <label className={label}>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={500} placeholder="optional" className={cn(field, "resize-none font-semibold")} /></label>
        <details open={!!log && (lhTest !== "NOT_TESTED" || !!cervicalMucus || !!bbt || intimacy)}>
          <summary className="min-h-[44px] cursor-pointer py-3 text-sm font-bold">Ovulation details</summary>
          <div className="flex flex-col gap-4 pt-1">
            <fieldset><legend className="mb-1.5 text-xs font-bold text-muted-ink">Ovulation test</legend>
              <div className="flex flex-wrap gap-2">{TESTS.map(([key, name]) => <button key={key} type="button" aria-pressed={lhTest === key} onClick={() => setLhTest(lhTest === key ? "NOT_TESTED" : key)} className={chip(lhTest === key)}>{name}</button>)}</div>
            </fieldset>
            <fieldset><legend className="mb-1.5 text-xs font-bold text-muted-ink">Cervical fluid</legend>
              <div className="flex flex-wrap gap-2">{FLUIDS.map(([key, name]) => <button key={key} type="button" aria-pressed={cervicalMucus === key} onClick={() => setMucus(cervicalMucus === key ? undefined : key)} className={chip(cervicalMucus === key)}>{name}</button>)}</div>
            </fieldset>
            <label className={label}>Morning temperature<input inputMode="decimal" value={bbt} onChange={e => setBbt(e.target.value)} maxLength={8} placeholder="e.g. 36.6" className={field} /></label>
            <button type="button" aria-pressed={intimacy} onClick={() => setIntimacy(!intimacy)} className={cn(chip(intimacy), "self-start")}>💗 Intimacy</button>
          </div>
        </details>
        <button disabled={empty} className={primary}>Save</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}
