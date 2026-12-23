"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useGlobal } from "@/context/GlobalContext";
import { differenceInDays, parseISO } from "date-fns";

// Panel colours for the local hour: night, dawn, day, dusk
function skyFor(timeZone?: string) {
  let hour = 12;
  try {
    hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  } catch {
    // Unknown timezone: keep the daytime colours
  }
  if (hour < 5 || hour >= 20) return "bg-[#16283B] text-white";
  if (hour < 8) return "bg-[#F3DDD0] text-ink";
  if (hour < 17) return "bg-[#D5E8EF] text-ink";
  return "bg-[#6B4358] text-white";
}

export default function CoupleLoveHero() {
  const {
    relationshipMode,
    activeUser,
    husbandName,
    wifeName,
    husbandPhoto,
    wifePhoto,
    husbandLocation,
    wifeLocation,
    husbandTimezone,
    wifeTimezone,
    relationshipStartDate,
    sendInteraction
  } = useGlobal();

  const [timeH, setTimeH] = useState("");
  const [timeW, setTimeW] = useState("");
  const [hugSent, setHugSent] = useState(false);
  const [kissSent, setKissSent] = useState(false);
  const [noteSent, setNoteSent] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateTime = () => {
      try {
        const h = new Date().toLocaleTimeString("en-US", { timeZone: husbandTimezone || "Asia/Dubai", hour: "2-digit", minute: "2-digit" });
        const w = new Date().toLocaleTimeString("en-US", { timeZone: wifeTimezone || "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
        setTimeH(h);
        setTimeW(w);
      } catch (e) {
        // Fallback
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, [husbandTimezone, wifeTimezone]);

  // Calculate Days Together
  const startDate = relationshipStartDate ? parseISO(relationshipStartDate) : new Date(2024, 0, 1);
  const daysTogether = Math.max(1, differenceInDays(new Date(), startDate));

  // Next Milestone (e.g. 100, 365, 500, 600, 1000 days)
  const milestones = [100, 200, 365, 500, 600, 730, 1000, 1500, 2000];
  const nextMilestone = milestones.find(m => m > daysTogether) || (Math.floor(daysTogether / 500) + 1) * 500;
  const daysToNextMilestone = nextMilestone - daysTogether;

  const handleSendHug = () => {
    setHugSent(true);
    sendInteraction("HUG");
    setTimeout(() => setHugSent(false), 2500);
  };

  const handleSendKiss = () => {
    setKissSent(true);
    sendInteraction("KISS");
    setTimeout(() => setKissSent(false), 2500);
  };

  const handleSendNote = () => {
    if (!noteText.trim()) return;
    sendInteraction("CARE_NOTE", noteText.trim(), "PARTNER");
    setNoteText("");
    setShowNoteModal(false);
    setNoteSent(true);
    setTimeout(() => setNoteSent(false), 3000);
  };

  const partnerName = activeUser === "HUSBAND" ? wifeName : husbandName;

  const people = [
    { role: "HUSBAND", name: husbandName, photo: husbandPhoto, time: timeH, tz: husbandTimezone, city: husbandLocation?.city, avatar: "bg-amber-500" },
    { role: "WIFE", name: wifeName, photo: wifePhoto, time: timeW, tz: wifeTimezone, city: wifeLocation?.city, avatar: "bg-rose-500" },
  ];

  const actions = [
    { icon: "💋", label: kissSent ? "Kiss sent" : "Kiss", onClick: handleSendKiss },
    { icon: "🫂", label: hugSent ? "Hug sent" : "Hug", onClick: handleSendHug },
    { icon: "💌", label: noteSent ? "Note sent" : "Love note", onClick: () => setShowNoteModal(true) },
  ];

  return (
    <div className="glass-panel overflow-hidden rounded-3xl">
      {/* Both local times, each tinted like the sky at that hour */}
      <div className="grid grid-cols-2">
        {people.map((person) => (
          <div key={person.role} className={`flex flex-col gap-5 p-4 ${skyFor(person.tz)}`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className={`h-8 w-8 shrink-0 overflow-hidden rounded-full flex items-center justify-center text-sm font-bold text-white ${person.avatar}`}>
                {person.photo ? (
                  <img src={person.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  (person.name || person.role).charAt(0).toUpperCase()
                )}
              </div>
              <span className="truncate text-sm font-bold">
                {person.name}
                {activeUser === person.role && <span className="font-medium opacity-75"> (you)</span>}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold leading-none tracking-tight tabular-nums">{person.time || "--:--"}</span>
              {relationshipMode === "DISTANCE" && (
                <span className="mt-1.5 truncate text-xs font-medium opacity-80">{person.city}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-baseline justify-between gap-3 px-4 pt-4">
        <p className="text-sm font-medium text-muted-ink">
          <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">{daysTogether.toLocaleString()}</span> days together
        </p>
        <p className="text-xs font-medium text-muted-ink">
          {daysToNextMilestone} to go until {nextMilestone.toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 p-4">
        {actions.map((action) => (
          <button
            key={action.icon}
            onClick={action.onClick}
            className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-sunk px-1 text-xs font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50 active:bg-brand-100"
          >
            <span aria-hidden className="text-base">{action.icon}</span>
            {action.label}
          </button>
        ))}
      </div>

      {/* Love Note Modal */}
      {mounted && showNoteModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl border border-rose-200 bg-white p-5 shadow-2xl flex flex-col gap-3 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-black text-ink flex items-center gap-1.5">
                💌 Send a Sweet Love Note to {partnerName}
              </span>
              <button onClick={() => setShowNoteModal(false)} className="text-slate-400 hover:text-slate-600 font-bold p-1">✕</button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write a sweet message, compliment, or romantic thought..."
              className="w-full h-24 rounded-2xl border border-line bg-sunk p-3 text-xs font-medium text-ink focus:outline-none focus:border-brand-500 resize-none"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowNoteModal(false)}
                className="flex-1 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-600 active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSendNote}
                disabled={!noteText.trim()}
                className="flex-1 py-2 text-xs font-bold rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white shadow-md active:scale-95 transition-all"
              >
                Send 💌
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
