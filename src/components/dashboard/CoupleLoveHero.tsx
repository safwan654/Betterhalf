"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { differenceInCalendarDays, parseISO } from "date-fns";
import Sheet, { field } from "@/components/sheet";
import { useEmojiBurst } from "@/components/dashboard/emoji-burst";
import { useChat } from "@/context/ChatContext";
import { useGlobal } from "@/context/GlobalContext";
import { unanswered } from "@/lib/love";
import { cn } from "@/lib/utils";

const MILESTONES = [100, 200, 365, 500, 600, 730, 1000, 1500, 2000];
const LINE = "M0 20 H52 l7 -9 l8 20 l9 -27 l8 22 l6 -6 H270 l7 -9 l8 20 l9 -27 l8 22 l6 -6 H360";

// Count up to a number when it first appears
function useCountUp(target: number) {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - started) / 1100));
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

/** Days together with both photos, then a kiss, a hug, a note or the chat */
export default function CoupleLoveHero() {
  const { activeUser, husbandName, wifeName, husbandPhoto, wifePhoto, relationshipStartDate, sendInteraction, loveLast } = useGlobal();
  const { unread } = useChat();
  const { burst, layer } = useEmojiBurst();
  const [sent, setSent] = useState("");
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const [reading, setReading] = useState<string | null>(null);
  const closeNote = useCallback(() => setReading(null), []);
  const close = useCallback(() => setWriting(false), []);

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(""), 2500);
    return () => clearTimeout(timer);
  }, [sent]);

  const days = Math.max(1, differenceInCalendarDays(new Date(), relationshipStartDate ? parseISO(relationshipStartDate) : new Date(2024, 0, 1)));
  const next = MILESTONES.find(m => m > days) ?? (Math.floor(days / 500) + 1) * 500;
  const shownDays = useCountUp(days);
  const partnerName = activeUser === "HUSBAND" ? wifeName : husbandName;

  const send = (what: string, emoji: string, action: () => void) => {
    action();
    burst(emoji);
    setSent(what);
  };
  const kiss = () => send("Kiss", "💋", () => sendInteraction("KISS"));
  const hug = () => send("Hug", "🫂", () => sendInteraction("HUG"));
  const waiting = unanswered(loveLast, activeUser === "WIFE" ? "wife" : "husband", new Date());
  const sendNote = () => {
    if (!note.trim()) return;
    send("Note", "💌", () => sendInteraction("CARE_NOTE", note.trim(), "PARTNER"));
    setNote("");
    close();
  };

  const people = [
    { name: husbandName, photo: husbandPhoto, look: "bg-honey text-umber" },
    { name: wifeName, photo: wifePhoto, look: "-ml-4 bg-blush text-berry" },
  ];
  const button = "glass-panel relative flex flex-col items-center gap-1 rounded-3xl py-3 text-[13px] font-bold shadow-sm transition-transform active:scale-95";

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-sunset p-5 pb-6 text-white shadow-lg">
        {layer}
        <svg aria-hidden viewBox="0 0 360 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0.5 h-5 w-full opacity-70" fill="none">
          <path d={LINE} pathLength={100} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="pulse-line" />
        </svg>
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="text-5xl font-black leading-none tabular-nums">{shownDays.toLocaleString()}</p>
            <p className="mt-1.5 text-lg font-black leading-tight">days together</p>
            <p className="mt-1 text-[15px] font-bold">{next - days} to go until {next.toLocaleString()}</p>
          </div>
          <div className="relative flex shrink-0">
            {people.map((person, i) => (
              <span key={i} className={cn("flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white text-3xl font-black shadow-md", person.look)}>
                {person.photo ? <img src={person.photo} alt={person.name} className="h-full w-full object-cover" /> : (person.name || "?").charAt(0).toUpperCase()}
              </span>
            ))}
            <button onClick={kiss} aria-label={`Send ${partnerName} a kiss`} className="absolute left-1/2 top-[46px] flex h-12 w-12 -translate-x-1/2 items-center justify-center active:scale-90">
              <span aria-hidden className="heart-beat text-3xl leading-none drop-shadow">💗</span>
            </button>
          </div>
        </div>
        {waiting && (
          <div className="pop relative mt-4 flex items-center gap-2.5 rounded-2xl bg-white py-2 pl-3 pr-2 text-ink">
            <span aria-hidden className="text-2xl">{waiting.kind === "HUG" ? "🫂" : waiting.kind === "KISS" ? "💋" : "💌"}</span>
            {waiting.kind === "CARE_NOTE" && waiting.note
              ? <button onClick={() => setReading(waiting.note)} aria-label={`Read the note from ${partnerName}`} className="min-w-0 flex-1 text-left text-[15px] font-black leading-snug"><span className="line-clamp-3 break-words">{partnerName}: <span className="font-semibold">{waiting.note}</span></span></button>
              : <p className="min-w-0 flex-1 text-[15px] font-black leading-snug">{partnerName} sent you a {waiting.kind === "HUG" ? "hug" : waiting.kind === "KISS" ? "kiss" : "note"}</p>}
            <button onClick={waiting.kind === "HUG" ? hug : kiss} className="min-h-[40px] shrink-0 rounded-full bg-candy px-3.5 text-[13px] font-black text-white active:scale-95">{waiting.kind === "HUG" ? "Hug back" : "Kiss back"}</button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-4 gap-3">
        <button onClick={kiss} className={button}><span aria-hidden className="text-3xl">💋</span>{sent === "Kiss" ? "Sent!" : "Kiss"}</button>
        <button onClick={hug} className={button}><span aria-hidden className="text-3xl">🫂</span>{sent === "Hug" ? "Sent!" : "Hug"}</button>
        <button onClick={() => setWriting(true)} className={button}><span aria-hidden className="text-3xl">💌</span>{sent === "Note" ? "Sent!" : "Note"}</button>
        <Link href="/chat" className={button}>
          <span aria-hidden className="text-3xl">💬</span>Chat
          {unread > 0 && <span className="pop absolute -right-1 -top-1 flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-xs font-black text-white">{unread > 9 ? "9+" : unread}<span className="sr-only"> unread</span></span>}
        </Link>
      </div>

      {reading && <Sheet title={`From ${partnerName} 💌`} onClose={closeNote}><p className="whitespace-pre-wrap break-words text-lg font-semibold leading-relaxed">{reading}</p></Sheet>}

      {writing && (
        <Sheet title={`A note for ${partnerName}`} onClose={close}>
          <textarea aria-label="Your note" value={note} onChange={e => setNote(e.target.value)} rows={4} maxLength={300} autoFocus placeholder="Something sweet" className={cn(field, "resize-none font-semibold")} />
          <button onClick={sendNote} disabled={!note.trim()} className="rounded-2xl bg-candy py-3.5 text-base font-black text-white active:scale-95 disabled:opacity-40">Send 💌</button>
        </Sheet>
      )}
    </>
  );
}
