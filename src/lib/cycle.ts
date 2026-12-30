import { addDays, differenceInCalendarDays, format, parseISO, startOfDay } from "date-fns";
import type { CycleSettings, OvulationLog, PeriodCycle } from "@/context/GlobalContext";
import { CyclePhaseInfo, calculateCyclePhases } from "@/lib/cycle-calculator";

type Logs = Record<string, OvulationLog>;
const key = (date: Date) => format(date, "yyyy-MM-dd");
const dayOf = (saved: string) => startOfDay(parseISO(saved));
const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

export const SYMPTOMS: [string, string][] = [
  ["Mild Cramping", "Cramps"], ["Back Pain", "Back pain"], ["Fatigue", "Tired"], ["Headache", "Headache"], ["Bloating", "Bloating"], ["Nausea", "Nausea"],
  ["Tender Breasts", "Tender breasts"], ["Acne / Skin Glow", "Skin changes"], ["Cravings", "Cravings"], ["Bad Sleep", "Bad sleep"],
  ["High Energy", "Lots of energy"], ["Libido Spike", "Higher desire"], ["Mood Shift", "Mood changes"],
];
export const FLOWS: [NonNullable<OvulationLog["flow"]>, string][] = [["SPOTTING", "Spotting"], ["LIGHT", "Light"], ["MEDIUM", "Medium"], ["HEAVY", "Heavy"]];
export const MOODS: [NonNullable<OvulationLog["mood"]>, string][] = [["HAPPY", "😊 Happy"], ["CALM", "😌 Calm"], ["SAD", "😢 Sad"], ["ANGRY", "😠 Angry"], ["WORRIED", "😟 Worried"]];
export const nameIn = (list: [string, string][], value?: string) => list.find(([k]) => k === value)?.[1];

/** Oldest first. A period still going on counts up to today. */
function history(cycles: PeriodCycle[], today: Date) {
  return cycles
    .map(c => ({ start: dayOf(c.startDate), end: c.endDate ? dayOf(c.endDate) : today, ended: !!c.endDate }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}
export const periodDays = (cycle: PeriodCycle) => (cycle.endDate ? differenceInCalendarDays(parseISO(cycle.endDate), parseISO(cycle.startDate)) + 1 : null);

const middle = (numbers: number[]) => {
  const sorted = [...numbers].sort((a, b) => a - b), half = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2);
};

export interface CycleLearned {
  /** Each finished cycle, oldest first */
  cycles: { start: Date; length: number }[];
  cycleLength: number | null;
  periodLength: number | null;
  /** Give or take this many days */
  spread: number;
}
export function learn(cycles: PeriodCycle[], today = startOfDay(new Date())): CycleLearned {
  const past = history(cycles, today);
  const gaps = past.slice(1)
    .map((c, i) => ({ start: past[i].start, length: differenceInCalendarDays(c.start, past[i].start) }))
    // Outside this it is a forgotten or repeated entry, not a cycle
    .filter(c => c.length >= 15 && c.length <= 60);
  const recent = gaps.slice(-6).map(c => c.length);
  const lasted = past.filter(c => c.ended).slice(-6).map(c => differenceInCalendarDays(c.end, c.start) + 1).filter(n => n > 0 && n <= 15);
  return {
    cycles: gaps,
    cycleLength: recent.length >= 2 ? middle(recent) : null,
    periodLength: lasted.length >= 2 ? middle(lasted) : null,
    spread: recent.length >= 2 ? Math.min(7, Math.max(1, Math.ceil((Math.max(...recent) - Math.min(...recent)) / 2))) : 0,
  };
}

export interface Forecast { info: CyclePhaseInfo | null; settings: CycleSettings; learned: CycleLearned; auto: boolean; fromTest: boolean; }

/** The one forecast everything uses: her own dates once there are enough of them, otherwise the lengths she set. */
export function forecast({ cycles, periodActive, periodStartDate, settings, logs }: {
  cycles: PeriodCycle[]; periodActive: boolean; periodStartDate: string | null; settings: CycleSettings; logs: Logs;
}, now = new Date()): Forecast {
  const learned = learn(cycles, startOfDay(now));
  const auto = settings.auto !== false && learned.cycleLength !== null;
  const used = auto ? { ...settings, cycleLength: learned.cycleLength!, periodDuration: learned.periodLength ?? settings.periodDuration } : settings;
  // The history is what she can correct, so it decides once a period has ended
  const latest = cycles.map(c => c.startDate).sort().at(-1);
  const start = periodActive ? periodStartDate || latest : latest || periodStartDate;
  // A peak test comes about a day before ovulation, and beats counting days
  const peak = start && Object.keys(logs).filter(d => logs[d]?.lhTest === "PEAK" && d > key(addDays(dayOf(start), 5)) && d <= key(now)).sort()[0];
  const info = calculateCyclePhases({
    startDateStr: start, periodActive, cycleLength: used.cycleLength, lutealLength: used.lutealLength, currentDate: now,
    ovulation: peak ? addDays(parseISO(peak), 1) : undefined,
  });
  return { info, settings: used, learned, auto, fromTest: !!peak };
}

export type DayKind = "period" | "expected" | "fertile" | "ovulation";
/** What each day of the calendar is, past and up to six cycles ahead */
export function calendarDays(cycles: PeriodCycle[], { info, settings }: Forecast, today = startOfDay(new Date())): Record<string, DayKind> {
  const map: Record<string, DayKind> = {};
  const paint = (from: Date, count: number, kind: DayKind) => { for (let i = 0; i < count; i++) map[key(addDays(from, i))] = kind; };
  const fertile = (ovulation: Date) => { paint(addDays(ovulation, -5), 5, "fertile"); paint(ovulation, 1, "ovulation"); };
  const past = history(cycles, today);
  past.slice(1).forEach((c, i) => {
    const length = differenceInCalendarDays(c.start, past[i].start);
    if (length >= 15 && length <= 60) fertile(addDays(c.start, -settings.lutealLength));
  });
  if (info) {
    fertile(info.ovulationDate);
    // A late period is expected from today, not in the past
    const next = info.nextPeriodDate < today ? today : info.nextPeriodDate;
    for (let i = 0; i < 6; i++) {
      const start = addDays(next, i * settings.cycleLength);
      if (i > 0) fertile(addDays(start, -settings.lutealLength));
      paint(start, settings.periodDuration, "expected");
    }
  }
  past.forEach(c => paint(c.start, Math.min(60, differenceInCalendarDays(c.end, c.start) + 1), "period"));
  return map;
}

/** Feelings that came back at the same time in at least two cycles */
export function patterns(cycles: PeriodCycle[], logs: Logs, today = startOfDay(new Date())): string[] {
  const starts = history(cycles, today).map(c => c.start);
  const seen = new Map<string, Record<"before" | "during", Set<number>>>();
  for (const [date, log] of Object.entries(logs)) {
    if (!log) continue;
    const day = parseISO(date);
    const feelings = [...(log.symptoms ?? []).map(s => nameIn(SYMPTOMS, s) ?? s), ...(log.mood && !["HAPPY", "CALM"].includes(log.mood) ? [nameIn(MOODS, log.mood)!.slice(3)] : [])];
    starts.forEach((start, i) => {
      const offset = differenceInCalendarDays(day, start);
      const when = offset >= -5 && offset < 0 ? "before" : offset >= 0 && offset <= 4 ? "during" : null;
      if (when) feelings.forEach(f => { if (!seen.has(f)) seen.set(f, { before: new Set(), during: new Set() }); seen.get(f)![when].add(i); });
    });
  }
  const found: [number, string][] = [];
  seen.forEach((sets, feeling) => {
    if (sets.before.size >= 2) found.push([sets.before.size, `${feeling}: in the days before your period (${sets.before.size} times)`]);
    if (sets.during.size >= 2) found.push([sets.during.size, `${feeling}: at the start of your period (${sets.during.size} times)`]);
  });
  return found.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, text]) => text);
}

/** Only what is outside the ranges health services call usual. Not a diagnosis. */
export function worthAsking(cycles: PeriodCycle[], logs: Logs, periodActive: boolean, today = startOfDay(new Date())): string[] {
  const past = history(cycles, today), list: string[] = [], last = past[past.length - 1];
  const lengths = learn(cycles, today).cycles.slice(-6).map(c => c.length);
  if (lengths.filter(n => n < 21).length >= 2) list.push("Your periods often come less than 21 days apart.");
  if (lengths.filter(n => n > 38).length >= 2) list.push("Your periods often come more than 38 days apart.");
  if (last && !periodActive && differenceInCalendarDays(today, last.start) >= 90) list.push("You haven't added a period for 3 months.");
  if (last && periodActive && differenceInCalendarDays(today, last.start) + 1 > 7) list.push(`This period has lasted ${days(differenceInCalendarDays(today, last.start) + 1)}.`);
  else if (past.filter(c => c.ended).slice(-3).filter(c => differenceInCalendarDays(c.end, c.start) + 1 > 7).length >= 2) list.push("Your periods often last more than 7 days.");
  const during = (d: Date) => past.some(c => d >= c.start && d <= c.end);
  if (Object.entries(logs).some(([d, log]) => log?.flow && differenceInCalendarDays(today, parseISO(d)) <= 60 && !during(parseISO(d)))) list.push("You noted bleeding between periods.");
  return list;
}

export function doctorReport(name: string, cycles: PeriodCycle[], logs: Logs, { learned }: Forecast, periodActive: boolean, today = startOfDay(new Date())): string {
  const past = history(cycles, today).slice(-12), from = past[0]?.start;
  const lengths = learned.cycles.slice(-11), recent = lengths.map(c => c.length);
  const count = new Map<string, number>();
  Object.entries(logs).forEach(([d, log]) => {
    if (!log || !from || parseISO(d) < from) return;
    [...(log.symptoms ?? []).map(s => nameIn(SYMPTOMS, s) ?? s), ...(log.flow === "HEAVY" ? ["Heavy flow"] : [])].forEach(s => count.set(s, (count.get(s) ?? 0) + 1));
  });
  const asks = worthAsking(cycles, logs, periodActive, today);
  return [
    `Period report for ${name}`, format(today, "d MMMM yyyy"), "",
    `Usual cycle: ${learned.cycleLength ? days(learned.cycleLength) : "not enough dates yet"}`,
    ...(recent.length > 1 ? [`Shortest and longest: ${Math.min(...recent)} and ${days(Math.max(...recent))}`] : []),
    `Usual period: ${learned.periodLength ? days(learned.periodLength) : "not enough dates yet"}`,
    "", "Periods",
    ...past.reverse().map(c => {
      const cycle = lengths.find(l => l.start.getTime() === c.start.getTime());
      return `${format(c.start, "d MMM yyyy")}: ${c.ended ? `lasted ${days(differenceInCalendarDays(c.end, c.start) + 1)}` : "still going"}${cycle ? `, next one after ${days(cycle.length)}` : ""}`;
    }),
    ...(count.size ? ["", "Noted", ...Array.from(count).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s}: ${days(n)}`)] : []),
    ...(asks.length ? ["", "To ask about", ...asks] : []),
  ].join("\n");
}

const hijriMonth = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric" });
/** Days of Ramadan that fell in a period. The start of Ramadan can differ by a day, so she can correct the total. */
export function ramadanDays(cycles: PeriodCycle[], today = startOfDay(new Date())): number {
  const missed = new Set<string>();
  history(cycles, today).forEach(c => {
    for (let d = c.start, i = 0; d <= c.end && i < 60; d = addDays(d, 1), i++) if (hijriMonth.format(d).startsWith("9")) missed.add(key(d));
  });
  return missed.size;
}
