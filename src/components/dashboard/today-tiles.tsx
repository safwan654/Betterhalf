"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ChevronRight } from "lucide-react";
import Sheet from "@/components/sheet";
import CoupleQuestionWidget from "@/components/dashboard/CoupleQuestionWidget";
import { useGlobal } from "@/context/GlobalContext";
import { getTodayCoupleQuestion } from "@/lib/couple-questions";
import { forecast } from "@/lib/cycle";
import { getDailyIdea } from "@/lib/daily-ideas";
import { MOOD_CONFIGS } from "@/lib/journal";
import { money } from "@/lib/money";
import { nextPrayer, timeLeft } from "@/lib/next-prayer";
import { cn } from "@/lib/utils";

// The local time somewhere, with a little sky for the hour
function clockIn(timeZone: string, now: Date) {
  let zone: string | undefined = timeZone;
  try { new Intl.DateTimeFormat("en-GB", { timeZone }); } catch { zone = undefined; }
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", hourCycle: "h23" }).format(now));
  const sky = hour < 5 || hour >= 20 ? "🌙" : hour < 8 ? "🌅" : hour < 17 ? "☀️" : "🌇";
  return `${now.toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" })} ${sky}`;
}
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

function Tile({ href, emoji, title, text, look }: { href: string; emoji: string; title: string; text: string; look: string }) {
  return (
    <Link href={href} className={cn("flex min-h-[132px] min-w-0 flex-col justify-between gap-2 rounded-3xl bg-gradient-to-br p-4 shadow-sm transition-transform active:scale-95", look)}>
      <span aria-hidden className="text-3xl leading-none">{emoji}</span>
      <span className="min-w-0"><span className="block truncate text-xl font-black leading-tight">{title}</span><span className="line-clamp-2 break-words text-sm font-bold leading-snug">{text}</span></span>
    </Link>
  );
}

/** Today at a glance: prayer, partner, cycle or money, and to-dos */
export default function TodayTiles() {
  const {
    activeUser, husbandName, wifeName, husbandLocation, wifeLocation, husbandTimezone, wifeTimezone, madhhab, tasks, journalEntries,
    periodActive, periodStartDate, periodCycles, cycleSettings, ovulationLogs, liquidBalances, currencies,
  } = useGlobal();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const her = activeUser === "WIFE";
  const partnerName = her ? husbandName : wifeName;
  const prayer = nextPrayer(her ? wifeLocation : husbandLocation, madhhab, now);
  const entry = journalEntries[format(now, "yyyy-MM-dd")];
  const mood = entry?.[her ? "husband" : "wife"]?.mood;
  const look = mood ? MOOD_CONFIGS[mood] : null;
  const todo = tasks.filter(t => !t.completed);

  const cycle = () => {
    const { info } = forecast({ cycles: periodCycles, periodActive, periodStartDate, settings: cycleSettings, logs: ovulationLogs }, now);
    if (!info) return ["My cycle", "Add your last period"];
    if (periodActive) return [`Day ${info.cycleDay}`, "of your period"];
    const left = info.daysUntilNextPeriod;
    if (left > 0) return [days(left), "until your period"];
    // After two weeks a missing entry is likelier than a late period
    return left === 0 ? ["Today", "your period may start"] : left >= -14 ? [`${days(-left)} late`, "Tap when it starts"] : ["My cycle", "Add your last period"];
  };
  const [cycleTitle, cycleText] = her ? cycle() : ["", ""];

  return (
    <section aria-label="Today" className="grid grid-cols-2 gap-3">
      {her && periodActive
        ? <Tile href="/spiritual" emoji="🤍" title="Resting" text="Prayers are paused" look="from-orange-100 to-honey text-umber" />
        : <Tile href="/spiritual" emoji="🕌" title={prayer?.name ?? "Prayers"} text={prayer ? `in ${timeLeft(prayer.date, now)}` : "Open"} look="from-orange-100 to-honey text-umber" />}
      <Tile href="/journal" emoji={look?.emoji ?? (her ? "👦" : "👧")} title={look ? look.label.split(/ [&/] /)[0] : partnerName} text={`${look ? `${partnerName}, ` : ""}${clockIn(her ? husbandTimezone : wifeTimezone, now)}`} look="from-rose-100 to-blush text-berry" />
      {her
        ? <Tile href="/health" emoji="🌸" title={cycleTitle} text={cycleText} look="from-[#FFE9E3] to-[#FFC9BC] text-[#8A1F1F]" />
        : <Tile href="/finance" emoji="💰" title={money(liquidBalances.wife, currencies.wife)} text={`${wifeName} has left`} look="from-[#FFE9E3] to-[#FFC9BC] text-[#8A1F1F]" />}
      <Tile href="/tasks" emoji="✅" title={todo.length ? `${todo.length} to do` : "All done"} text={todo[0]?.title ?? "Nothing to do"} look="from-amber-100 to-amber-200 text-amber-900" />
    </section>
  );
}

/** The daily question for both, and a little idea */
export function DailyQuestion() {
  const { activeUser, husbandName, wifeName, coupleDailyAnswers } = useGlobal();
  const [asking, setAsking] = useState(false);
  const close = useCallback(() => setAsking(false), []);
  const her = activeUser === "WIFE", partnerName = her ? husbandName : wifeName;
  const question = getTodayCoupleQuestion();
  const answers = coupleDailyAnswers[question.id] || {};
  const mine = her ? answers.wifeAnswer : answers.husbandAnswer, theirs = her ? answers.husbandAnswer : answers.wifeAnswer;

  return (
    <>
      <section className="glass-panel flex flex-col rounded-3xl px-4 shadow-sm">
        <button onClick={() => setAsking(true)} className="flex min-h-[72px] items-center gap-3 py-3 text-left">
          <span aria-hidden className="text-3xl">💭</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-black leading-snug">{question.question}</span>
            <span className="text-sm font-bold text-brand-600">{mine && theirs ? "You both answered. See them!" : mine ? `Waiting for ${partnerName}` : theirs ? `${partnerName} answered. Your turn!` : "Tap to answer"}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-ink" />
        </button>
        <p className="flex items-center gap-3 border-t border-line py-3 text-sm font-semibold"><span aria-hidden className="bob w-9 text-center text-2xl">🌷</span><span className="min-w-0 flex-1">{getDailyIdea()}</span></p>
      </section>

      {asking && <Sheet title="Today's question" onClose={close}><CoupleQuestionWidget /></Sheet>}
    </>
  );
}
