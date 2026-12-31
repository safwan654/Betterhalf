"use client";

import { useCallback, useState } from "react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { Pencil, Plus } from "lucide-react";
import Sheet, { field, label } from "@/components/sheet";
import { useGlobal } from "@/context/GlobalContext";
import { loveStreak, loveWeek } from "@/lib/love";
import { cn } from "@/lib/utils";

const today = () => format(new Date(), "yyyy-MM-dd");

function VisitSheet({ onClose }: { onClose: () => void }) {
  const { nextVisit, setNextVisit } = useGlobal();
  const current = nextVisit && nextVisit.date >= today() ? nextVisit : null;
  const [date, setDate] = useState(current?.date ?? "");
  const [place, setPlace] = useState(current?.place ?? "");
  const ready = date >= today();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setNextVisit({ date, place: place.trim(), setAt: current?.setAt ?? today() });
    onClose();
  };

  return (
    <Sheet title="When do you meet next?" onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <label className={label}>Date<input type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} className={cn(field, "min-h-[50px] appearance-none")} /></label>
        <label className={label}>Where (optional)<input value={place} onChange={e => setPlace(e.target.value)} maxLength={40} placeholder="Home" className={field} /></label>
        <button disabled={!ready} className="rounded-2xl bg-candy py-3.5 text-base font-black text-white active:scale-95 disabled:opacity-40">Save date</button>
        {current && <button type="button" onClick={() => { setNextVisit(null); onClose(); }} className="py-2 text-sm font-bold text-brand-700">Remove date</button>}
      </form>
    </Sheet>
  );
}

/** Counts down to the day they see each other again */
export function VisitCard() {
  const { nextVisit, relationshipMode, husbandTimezone, wifeTimezone } = useGlobal();
  const [editing, setEditing] = useState(false);
  const close = useCallback(() => setEditing(false), []);

  const left = nextVisit ? differenceInCalendarDays(parseISO(nextVisit.date), new Date()) : -1;
  // Couples who live together have nothing to count down to
  if (left < 0 && relationshipMode !== "DISTANCE" && husbandTimezone === wifeTimezone) return null;

  const total = nextVisit ? Math.max(1, differenceInCalendarDays(parseISO(nextVisit.date), parseISO(nextVisit.setAt))) : 1;
  const done = Math.min(100, Math.max(4, Math.round(((total - left) / total) * 100)));

  return (
    <>
      <button onClick={() => setEditing(true)} className="glass-panel flex w-full flex-col gap-3 rounded-3xl p-4 text-left shadow-sm transition-transform active:scale-[0.98]">
        <span className="flex w-full items-center gap-3">
          <span aria-hidden className="text-4xl">✈️</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-black leading-tight">{left < 0 ? "When do you meet next?" : left === 0 ? "You meet today! 🎉" : `${left} ${left === 1 ? "day" : "days"} until we meet`}</span>
            <span className="block break-words text-sm font-bold text-muted-ink">
              {left < 0 || !nextVisit ? "Add the date and count down together" : `${format(parseISO(nextVisit.date), left > 300 ? "EEEE d MMMM yyyy" : "EEEE d MMMM")}${nextVisit.place ? `, ${nextVisit.place}` : ""}`}
            </span>
          </span>
          {left < 0 ? <Plus aria-hidden className="h-5 w-5 shrink-0 text-brand-600" /> : <Pencil aria-hidden className="h-4 w-4 shrink-0 text-muted-ink" />}
        </span>
        {left >= 0 && <span aria-hidden className="block h-3 w-full overflow-hidden rounded-full bg-rose-100"><span className="block h-full rounded-full bg-sunset transition-[width] duration-700" style={{ width: `${done}%` }} /></span>}
      </button>
      {editing && <VisitSheet onClose={close} />}
    </>
  );
}

const SENT = ["No love sent", "One of you sent love", "You both sent love"];

/** Days in a row that both sent a kiss, hug or note */
export function LoveStreak() {
  const { activeUser, husbandName, wifeName, loveDays } = useGlobal();
  const now = new Date(), streak = loveStreak(loveDays, now), week = loveWeek(loveDays, now);
  const me = activeUser === "WIFE" ? "wife" : "husband", them = me === "wife" ? "husband" : "wife";
  const day = loveDays[format(now, "yyyy-MM-dd")] ?? {};
  const partnerName = me === "wife" ? husbandName : wifeName;
  const text = day[me] && day[them] ? "You both sent love today" : day[me] ? `Waiting for ${partnerName} today` : day[them] ? "Your turn today!" : "Both send a kiss, hug or note today";

  return (
    <section aria-label="Love streak" className="glass-panel flex flex-col gap-3 rounded-3xl p-4 shadow-sm">
      <div>
        <h3 className="text-[15px] font-black">{streak ? `🔥 ${streak} ${streak === 1 ? "day" : "days"} of love${streak > 1 ? " in a row" : ""}` : "🔥 Start your days of love"}</h3>
        <p className="text-sm font-bold text-muted-ink">{text}</p>
      </div>
      <div className="flex justify-between">
        {week.map((d, i) => (
          <span key={d.key} className="flex flex-col items-center gap-1 text-xs font-bold text-muted-ink">
            <span role="img" aria-label={`${d.name}: ${SENT[d.sent]}`} className={cn("flex h-10 w-10 items-center justify-center rounded-full text-lg", d.sent ? "bg-blush" : "bg-rose-50", i === 6 && "ring-2 ring-brand-400")}>
              <span aria-hidden key={d.sent} className={d.sent ? "pop" : ""}>{["", "🤍", "❤️"][d.sent]}</span>
            </span>
            <span aria-hidden>{d.letter}</span>
          </span>
        ))}
      </div>
    </section>
  );
}
