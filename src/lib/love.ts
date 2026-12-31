import { addDays, format } from "date-fns";

export type LoveKind = "KISS" | "HUG" | "CARE_NOTE";
/** The last love each person sent, kept until it is answered */
export interface LoveSent { kind: LoveKind; at: number; note: string | null }
export type LoveLast = Partial<Record<"husband" | "wife", LoveSent>>;
/** Who sent love on which day */
export type LoveDays = Record<string, { husband?: boolean; wife?: boolean }>;
export interface NextVisit { date: string; place: string; setAt: string }

const FRESH_MS = 3 * 864e5;
const dayKey = (date: Date) => format(date, "yyyy-MM-dd");
const both = (day?: LoveDays[string]) => !!day?.husband && !!day?.wife;

export const isLove = (type: string): type is LoveKind => type === "KISS" || type === "HUG" || type === "CARE_NOTE";

/** What the partner sent that has no answer yet */
export function unanswered(last: LoveLast, me: "husband" | "wife", now: Date) {
  const theirs = last[me === "wife" ? "husband" : "wife"];
  if (!theirs || now.getTime() - theirs.at > FRESH_MS) return null;
  return theirs.at > (last[me]?.at ?? 0) ? theirs : null;
}

/** Days in a row that both sent love. Today only counts once it is complete, but doesn't break the row before. */
export function loveStreak(days: LoveDays, today: Date) {
  let count = 0;
  for (let i = both(days[dayKey(today)]) ? 0 : 1; both(days[dayKey(addDays(today, -i))]); i++) count++;
  return count;
}

/** The last seven days, oldest first */
export const loveWeek = (days: LoveDays, today: Date) =>
  Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6), day = days[dayKey(date)];
    return { key: dayKey(date), letter: format(date, "EEEEE"), name: format(date, "EEEE"), sent: both(day) ? 2 : day?.husband || day?.wife ? 1 : 0 };
  });
