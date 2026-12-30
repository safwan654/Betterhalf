"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useGlobal } from "@/context/GlobalContext";
import { FinanceTransaction, Person, accountOf, counts, money, partnerOf, round } from "@/lib/money";
import { cn } from "@/lib/utils";
import Sheet, { AmountInput, field, label, readAmount } from "@/components/sheet";

export const CATEGORIES = [
  ["Food", "🛒"], ["Home", "🏠"], ["Travel", "🚕"], ["Shopping", "🛍️"], ["Health", "💊"], ["Family", "👨‍👩‍👧"], ["Bills", "🧾"], ["Other", "✨"],
] as const;
export const emojiFor = (category?: string) => CATEGORIES.find(([name]) => name === category)?.[1] ?? "💸";

export type EntryType = FinanceTransaction["type"];
interface Props { type: EntryType; entry?: FinanceTransaction; onClose: () => void; }

const TITLES: Record<EntryType, [string, string]> = {
  SENT: ["I sent money", "Edit money sent"],
  SPENT: ["Add spending", "Edit spending"],
  PENDING: ["Add a bill to pay", "Edit bill"],
};

export default function EntrySheet({ type, entry, onClose }: Props) {
  const { financeTransactions, setFinanceTransactions, currencies, balanceSetAt, activeUser, husbandName, wifeName, messagePartner } = useGlobal();
  const me: Person = activeUser === "WIFE" ? "WIFE" : "HUSBAND";
  const today = format(new Date(), "yyyy-MM-dd");
  const nameOf = (p: Person) => (p === "HUSBAND" ? husbandName : wifeName);

  const [who, setWho] = useState<FinanceTransaction["allocation"]>(entry?.allocation ?? me);
  const sender = who === "SHARED" ? me : who, partner = partnerOf(sender);
  const from = currencies[accountOf(sender)], to = currencies[accountOf(partner)];
  // The last transfer is the best guess for this month's
  const last = financeTransactions.filter(t => t.type === "SENT" && t.allocation === sender && t.id !== entry?.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const rate = from === to ? 1 : last?.received ? last.received / last.amount : 0;

  const [amount, setAmount] = useState(entry ? String(entry.amount) : "");
  const [received, setReceived] = useState(entry?.received ? String(entry.received) : "");
  const [guessed, setGuessed] = useState(!entry);
  const [name, setName] = useState(entry?.name ?? "");
  const [category, setCategory] = useState(entry?.category ?? "");
  const [date, setDate] = useState(entry?.date ?? today);
  const [sure, setSure] = useState(false);

  const changeAmount = (text: string) => {
    setAmount(text);
    if (guessed && rate && from !== to) setReceived(readAmount(text) ? String(round(readAmount(text) * rate)) : "");
  };

  const value = readAmount(amount), arrived = from === to ? value : readAmount(received);
  const ready = value > 0 && !!date && (type !== "SENT" || arrived > 0) && (type === "SENT" || !!(name.trim() || category));
  const account = accountOf(type === "SENT" ? partner : sender);
  const alreadyIncluded = type !== "PENDING" && !!date && !counts({ at: entry ? entry.at : Date.now(), date }, account, balanceSetAt);

  const save = () => {
    if (!ready) return;
    const next: FinanceTransaction = {
      ...entry,
      id: entry?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || (type === "SENT" ? "" : category),
      amount: value, date, type, allocation: who,
      ...(type === "SENT" ? { received: arrived } : category ? { category } : {}),
      ...(!entry && type !== "PENDING" ? { at: Date.now() } : {}),
    };
    setFinanceTransactions(entry ? financeTransactions.map(t => (t.id === entry.id ? next : t)) : [next, ...financeTransactions]);
    // The amount stays out of the notification, because it shows on a locked phone
    if (!entry && type === "SENT" && sender === me) messagePartner("I sent you money 💸 Tap to see it.", "/finance");
    onClose();
  };

  const remove = () => {
    if (!sure) return setSure(true);
    setFinanceTransactions(financeTransactions.filter(t => t.id !== entry?.id));
    onClose();
  };

  const canShare = from === to || entry?.allocation === "SHARED";

  return (
    <Sheet title={TITLES[type][entry ? 1 : 0]} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
        <label className={label}>
          {type === "SENT" ? `${nameOf(sender)} sent` : "How much?"}
          <AmountInput currency={from} value={amount} onChange={changeAmount} autoFocus={!entry} />
        </label>

        {type === "SENT" && from !== to && (
          <label className={label}>
            {nameOf(partner)} gets
            <AmountInput currency={to} value={received} onChange={text => { setGuessed(false); setReceived(text); }} />
            {value > 0 && arrived > 0 && (
              <span className="font-semibold">
                {money(1, from)} = {money(arrived / value, to)}{guessed && rate ? ". Same rate as last time, change it if it's different." : ""}
              </span>
            )}
          </label>
        )}

        {type !== "SENT" && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-xs font-bold text-muted-ink">What for?</legend>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map(([title, emoji]) => (
                <button
                  key={title}
                  type="button"
                  aria-pressed={category === title}
                  onClick={() => setCategory(category === title ? "" : title)}
                  className={cn("flex flex-col items-center gap-0.5 rounded-2xl border py-2 text-xs font-bold", category === title ? "border-brand-400 bg-candy text-cocoa" : "border-line bg-sunk text-muted-ink")}
                >
                  <span aria-hidden className="text-lg">{emoji}</span>{title}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            Note (optional)
            <input value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder={type === "SENT" ? "e.g. For January" : "e.g. Groceries"} className={field} />
          </label>
          <label className={label}>
            {type === "PENDING" ? "Due date" : "Date"}
            <input type="date" value={date} max={type === "PENDING" ? undefined : today} onChange={e => setDate(e.target.value)} className={cn(field, "h-[50px] appearance-none")} />
          </label>
        </div>

        {type !== "SENT" && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-muted-ink">Paid from</span>
            <div className="flex gap-2">
              {(["HUSBAND", "WIFE", ...(canShare ? ["SHARED" as const] : [])] as const).map(person => (
                <button
                  key={person}
                  type="button"
                  aria-pressed={who === person}
                  onClick={() => setWho(person)}
                  className={cn("min-w-0 flex-1 truncate rounded-2xl border px-2 py-2.5 text-sm font-bold", who === person
                    ? person === "WIFE" ? "border-blush-deep bg-blush text-berry" : person === "HUSBAND" ? "border-mint-deep bg-mint text-leaf" : "border-brand-300 bg-candy text-cocoa"
                    : "border-line bg-sunk text-muted-ink")}
                >
                  {person === "SHARED" ? "Half each" : nameOf(person)}
                </button>
              ))}
            </div>
          </div>
        )}

        {alreadyIncluded && (
          <p className="rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-700">
            {nameOf(type === "SENT" ? partner : sender)}&apos;s balance was typed in after this, so it already includes it and won&apos;t change.
          </p>
        )}

        <button disabled={!ready} className="rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white transition-transform active:scale-95 disabled:opacity-40">
          {entry ? "Save changes" : type === "SENT" ? "Save money sent" : type === "SPENT" ? "Save spending" : "Save bill"}
        </button>
        {entry && (
          <button type="button" onClick={remove} className={cn("rounded-2xl py-3 text-sm font-bold", sure ? "bg-rose-600 text-white" : "text-rose-600")}>
            {sure ? "Tap again to delete" : "Delete"}
          </button>
        )}
      </form>
    </Sheet>
  );
}
