"use client";

import { useRef, useState } from "react";

const LINE = "M0 20 H52 l7 -9 l8 20 l9 -27 l8 22 l6 -6 H270 l7 -9 l8 20 l9 -27 l8 22 l6 -6 H360";

/** A heartbeat travelling between the two people. Tapping the heart sends a kiss. */
export default function Heartbeat({ onTap, partnerName }: { onTap: () => void; partnerName: string }) {
  return (
    <div className="relative h-12 bg-gradient-to-r from-emerald-50 to-rose-50">
      <svg aria-hidden viewBox="0 0 360 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none">
        <path d={LINE} pathLength={100} stroke="#FFD6E1" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d={LINE} pathLength={100} stroke="#F48FB1" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="pulse-line" />
      </svg>
      <button
        onClick={onTap}
        aria-label={`Send ${partnerName} a kiss`}
        className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md active:scale-90"
      >
        <span aria-hidden className="heart-beat text-2xl leading-none">💗</span>
      </button>
    </div>
  );
}

const FLIGHT_MS = 1900;

/** Emojis that float up over a card, e.g. after sending a kiss. */
export function useEmojiBurst() {
  const [bursts, setBursts] = useState<{ id: number; emoji: string }[]>([]);
  const nextId = useRef(0);

  const burst = (emoji: string) => {
    const id = nextId.current++;
    setBursts(current => [...current, { id, emoji }]);
    setTimeout(() => setBursts(current => current.filter(b => b.id !== id)), FLIGHT_MS + 500);
  };

  const layer = (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {bursts.map(({ id, emoji }) =>
        Array.from({ length: 9 }, (_, i) => (
          <span
            key={`${id}-${i}`}
            className="fly-up absolute bottom-0"
            style={{ left: `${6 + ((i * 37) % 88)}%`, fontSize: 18 + ((i * 7) % 14), animationDelay: `${(i * 53) % 450}ms`, animationDuration: `${FLIGHT_MS}ms` }}
          >
            {i % 3 === 0 ? "💗" : emoji}
          </span>
        ))
      )}
    </div>
  );

  return { burst, layer };
}
