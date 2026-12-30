import { addDays } from "date-fns";
import { calculatePrayerTimes, UserLocation } from "@/lib/prayer-times";

const PRAYERS = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]] as const;

export function nextPrayer(location: UserLocation, madhhab: "STANDARD" | "HANAFI", now: Date) {
  // The partner's date can differ from this phone's, so look a day either side
  return [-1, 0, 1, 2]
    .flatMap(offset => {
      const day = calculatePrayerTimes(location, addDays(now, offset), madhhab);
      return PRAYERS.map(([key, name]) => ({ name, date: day[key].date }));
    })
    .filter(prayer => prayer.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
}

export function timeLeft(until: Date, now: Date) {
  const minutes = Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
