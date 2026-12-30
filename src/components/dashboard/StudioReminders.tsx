"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useGlobal } from "@/context/GlobalContext";
import { Order, reminders, watchOpenOrders } from "@/lib/studio";

/** Her craft orders that need attention, on her own home page */
export default function StudioReminders() {
  const { householdId, activeUser, studioOn } = useGlobal();
  const [orders, setOrders] = useState<Order[]>([]);
  const mine = studioOn && activeUser === "WIFE";

  useEffect(() => {
    if (householdId && mine) return watchOpenOrders(householdId, setOrders);
  }, [householdId, mine]);

  const list = mine ? reminders(orders, () => "") : [];
  if (!list.length) return null;
  return (
    <Link href="/more/studio" className="flex flex-col gap-1 rounded-3xl border border-rose-200 bg-rose-100 p-4 text-sm font-semibold active:scale-[0.98]">
      <span className="font-black">🎀 Studio reminders</span>
      {list.slice(0, 3).map((r, i) => <span key={i}>{r.text}</span>)}
      {list.length > 3 && <span className="text-xs font-bold text-berry">and {list.length - 3} more</span>}
    </Link>
  );
}
