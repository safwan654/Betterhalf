"use client";

import { useRef } from "react";
import Link from "next/link";
import Header from "@/components/layout/header";
import { useGlobal } from "@/context/GlobalContext";
import { money } from "@/lib/money";
import { STUDIO_NAME } from "@/lib/studio";
import { cn } from "@/lib/utils";

const GAMES = [["🎨", "Draw", "https://skribbl.io"], ["♟️", "Chess", "https://www.chess.com/play/online/friends"], ["🃏", "Cards", "https://playingcards.io/"], ["🕵️", "Words", "https://codenames.game/"]];

function Tile({ href, emoji, name, count = 0 }: { href: string; emoji: string; name: string; count?: number }) {
  return (
    <Link href={href} className="glass-panel relative flex min-h-[108px] flex-col items-center justify-center gap-2 rounded-3xl px-1 text-center shadow-sm transition-transform active:scale-95">
      <span aria-hidden className="text-4xl leading-none">{emoji}</span>
      <span className="text-[13px] font-bold leading-tight">{name}</span>
      {count > 0 && <span className="absolute -right-1 -top-1 flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-xs font-black text-white">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}

function WideTile({ href, emoji, name, text, look }: { href: string; emoji: string; name: string; text: string; look: string }) {
  return (
    <Link href={href} className={cn("col-span-2 flex min-h-[108px] flex-col justify-between rounded-3xl bg-gradient-to-br p-4 shadow-sm transition-transform active:scale-95", look)}>
      <span aria-hidden className="text-3xl leading-none">{emoji}</span>
      <span><span className="block text-[15px] font-black leading-tight">{name}</span><span className="text-xs font-bold">{text}</span></span>
    </Link>
  );
}

export default function MoreIndex() {
  const { pantryItems, callsByDate, tasks, globalSelectedDate, liquidBalances, currencies, activeUser, wifeName, studioOn, turnOnStudio } = useGlobal();

  // Tapping the heading five times shows the studio, for this home only
  const taps = useRef(0);
  const tapHeading = () => {
    if (!studioOn && ++taps.current === 5) turnOnStudio();
  };

  const her = activeUser === "WIFE";
  const todo = <Tile href="/tasks" emoji="✅" name="Tasks" count={tasks.filter(t => !t.completed).length} />;

  return (
    <div className="min-h-screen pb-36 text-ink">
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4">
        <h2 onClick={tapHeading} className="select-none text-lg font-black">More for your home</h2>

        <section className="grid grid-cols-3 gap-3">
          <Link href="/finance" className="col-span-3 flex items-center justify-between gap-3 rounded-3xl bg-sunset p-5 text-white shadow-lg transition-transform active:scale-95">
            <span className="min-w-0">
              <span className="block text-base font-black">Our Money</span>
              <span className="block break-words text-3xl font-black leading-tight">{money(liquidBalances.wife, currencies.wife)}</span>
              <span className="text-[15px] font-bold">{her ? "left to spend" : `${wifeName} has left`}</span>
            </span>
            <span aria-hidden className="text-5xl">💰</span>
          </Link>

          {studioOn
            ? <>
                <WideTile href="/more/studio" emoji="✂️" name={STUDIO_NAME} text={her ? "Your workspace" : "View only"} look="from-rose-100 to-blush text-berry" />
                <Tile href="/journal" emoji="📖" name="Journal" />
              </>
            : <WideTile href="/journal" emoji="📖" name="Journal" text="Our memories" look="from-rose-100 to-blush text-berry" />}
          {todo}
          <Tile href="/more/pantry" emoji="🛒" name="Shopping" count={pantryItems.filter(i => !i.checked).length} />
          <Tile href="/health" emoji="🌸" name="Health" />
          <Tile href="/more/network" emoji="📞" name="Family calls" count={(callsByDate[globalSelectedDate] || []).filter(c => c.status === "Due").length} />
          {studioOn
            ? <Tile href="/more/vault" emoji="🗂️" name="Papers" />
            : <WideTile href="/more/vault" emoji="🗂️" name="Papers" text="Where things are kept" look="from-orange-100 to-honey text-umber" />}
          <Tile href="/settings" emoji="⚙️" name="Settings" />
        </section>

        <section className="glass-panel flex flex-col gap-3 rounded-3xl p-4 shadow-sm">
          <h3 className="text-sm font-black">Play together</h3>
          <div className="grid grid-cols-4 gap-2">
            {GAMES.map(([emoji, name, href]) => (
              <a key={name} href={href} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-sunk py-2.5 text-xs font-bold active:scale-95"><span aria-hidden className="text-2xl">{emoji}</span>{name}</a>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
