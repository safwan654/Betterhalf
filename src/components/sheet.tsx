"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useKeyboardFit } from "@/lib/use-keyboard-fit";

export const field = "w-full rounded-2xl border border-line bg-sunk px-3.5 py-3 text-base font-bold text-ink placeholder:font-medium placeholder:text-muted-ink focus:border-brand-400 focus:outline-none";
export const label = "flex min-w-0 flex-col gap-1.5 text-xs font-bold text-muted-ink";

/** A panel that slides up from the bottom, where thumbs are */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const screen = useRef<HTMLDivElement>(null);
  useKeyboardFit(screen);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div ref={screen} className="fixed inset-x-0 top-0 z-[9999] flex h-[100dvh] items-end justify-center bg-ink/50 animate-in fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        className="flex max-h-[92%] w-full max-w-md flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] text-ink shadow-2xl animate-in slide-in-from-bottom-8 duration-200"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-sunk text-muted-ink"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function AmountInput({ currency, value, onChange, autoFocus }: { currency: string; value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
  return (
    <span className="flex items-center rounded-2xl border border-line bg-sunk px-3.5 focus-within:border-brand-400">
      <span className="font-bold text-muted-ink">{currency === "INR" ? "₹" : currency}</span>
      <input
        type="text"
        inputMode="decimal"
        placeholder="0"
        autoFocus={autoFocus}
        value={value}
        onChange={e => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        className="w-full min-w-0 bg-transparent py-3 pl-2 text-xl font-black text-ink placeholder:text-muted-ink/50 focus:outline-none"
      />
    </span>
  );
}

/** "45,000.50" to a number, or 0 when it isn't one */
export const readAmount = (text: string) => {
  const amount = Number(text.replace(/,/g, ""));
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0;
};
