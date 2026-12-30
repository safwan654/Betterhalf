"use client";

import { useRef, useState } from "react";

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
