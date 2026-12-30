"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Step } from "@/lib/studio";
import { cn } from "@/lib/utils";

export const STEP_COLORS: Record<Step, string> = {
  BOOKED: "bg-amber-100 text-amber-700", MAKING: "bg-candy text-cocoa", READY: "bg-mint text-leaf", DELIVERED: "bg-blush text-berry",
};
export const primary = "rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white transition-transform active:scale-95 disabled:opacity-40";

/** The time now, ticking while something is running */
export function useNow(fast: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), fast ? 1000 : 60000);
    return () => clearInterval(timer);
  }, [fast]);
  return now;
}

export function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2 rounded-2xl border border-line bg-white p-4", className)}>
      {title && <h3 className="text-sm font-black">{title}</h3>}
      {children}
    </section>
  );
}

export function Line({ name, value, className }: { name: React.ReactNode; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 text-sm font-semibold", className)}>
      <span className="min-w-0 break-words">{name}</span><span className="shrink-0 font-black">{value}</span>
    </div>
  );
}

/** A little celebration when an order is finished */
export function Hearts() {
  // Outside the sheet, so it isn't cut off by it
  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[10000] overflow-hidden">
      {["💗", "🎀", "✨", "💚", "🌸", "💗", "🎁", "✨", "💕"].map((heart, i) => (
        <span key={i} className="studio-heart absolute -bottom-10 text-3xl" style={{ left: `${5 + i * 10.5}%`, animationDelay: `${(i * 5 % 9) * 70}ms` }}>{heart}</span>
      ))}
    </div>,
    document.body,
  );
}

export function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <button type="button" onClick={() => (sure ? onDelete() : setSure(true))} className={cn("rounded-2xl py-3 text-sm font-bold", sure ? "bg-rose-600 text-white" : "text-rose-600")}>
      {sure ? "Tap again to delete" : "Delete"}
    </button>
  );
}
