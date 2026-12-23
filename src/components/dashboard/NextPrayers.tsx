"use client";

import { useEffect, useState } from "react";
import { addDays } from "date-fns";
import { useGlobal } from "@/context/GlobalContext";
import { calculatePrayerTimes, UserLocation } from "@/lib/prayer-times";

const PRAYERS = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]] as const;

function nextPrayer(location: UserLocation, madhhab: "STANDARD" | "HANAFI", now: Date) {
  // The partner's date can differ from this phone's, so look a day either side
  return [-1, 0, 1, 2]
    .flatMap(offset => {
      const day = calculatePrayerTimes(location, addDays(now, offset), madhhab);
      return PRAYERS.map(([key, name]) => ({ name, date: day[key].date }));
    })
    .filter(prayer => prayer.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
}

function timeLeft(until: Date, now: Date) {
  const minutes = Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export default function NextPrayers() {
  const { husbandName, wifeName, husbandLocation, wifeLocation, madhhab } = useGlobal();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const people = [
    { name: husbandName, location: husbandLocation, panel: "bg-emerald-100", text: "text-leaf" },
    { name: wifeName, location: wifeLocation, panel: "bg-rose-100", text: "text-berry" },
  ];

  return (
    <section aria-label="Next prayers" className="grid grid-cols-2 gap-3">
      {people.map((person, i) => {
        const next = nextPrayer(person.location, madhhab, now);
        return (
          <div key={i} className={`flex min-w-0 flex-col gap-1 rounded-3xl p-4 ${person.panel} ${person.text}`}>
            <span className="truncate text-xs font-semibold">{person.name}&apos;s next prayer</span>
            {next && (
              <>
                <span className="text-lg font-bold leading-tight text-ink">{next.name}</span>
                <span className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                  <span aria-hidden className="bob">🕌</span> in {timeLeft(next.date, now)}
                </span>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
