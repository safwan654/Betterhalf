"use client";

import { useCallback, useState } from "react";
import { addMonths, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, Pencil, Plus, Send, ShoppingBag, Wallet } from "lucide-react";
import Header from "@/components/layout/header";
import EntrySheet, { CATEGORIES, EntryType, emojiFor } from "@/components/finance/entry-sheet";
import { BalanceSheet, CurrencySheet } from "@/components/finance/account-sheets";
import { useGlobal } from "@/context/GlobalContext";
import { Account, FinanceTransaction, Person, accountOf, money, partnerOf, round } from "@/lib/money";
import { cn } from "@/lib/utils";

type Open =
  | { sheet: "entry"; type: EntryType; entry?: FinanceTransaction }
  | { sheet: "currency"; then?: EntryType }
  | { sheet: "balance"; account: Account };

const sum = (list: number[]) => round(list.reduce((a, b) => a + b, 0));

export default function Finance() {
  const { financeTransactions, setFinanceTransactions, liquidBalances, balanceSetAt, currencies, accountCurrency, activeUser, husbandName, wifeName } = useGlobal();
  const [open, setOpen] = useState<Open | null>(null);
  const [month, setMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const close = useCallback(() => setOpen(null), []);

  const me: Person = activeUser === "WIFE" ? "WIFE" : "HUSBAND";
  const today = format(new Date(), "yyyy-MM-dd"), thisMonth = today.slice(0, 7);
  const nameOf = (p: Person) => (p === "HUSBAND" ? husbandName : wifeName);
  const needsCurrency = !accountCurrency.husband || !accountCurrency.wife;
  const start = (type: EntryType) => setOpen(needsCurrency ? { sheet: "currency", then: type } : { sheet: "entry", type });
  const moveMonth = (by: number) => setMonth(format(addMonths(parseISO(`${month}-01`), by), "yyyy-MM"));

  const bills = financeTransactions.filter(t => t.type === "PENDING").sort((a, b) => a.date.localeCompare(b.date));
  const entries = financeTransactions.filter(t => t.type !== "PENDING" && t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.at ?? 0) - (a.at ?? 0));
  const days = Array.from(new Set(entries.map(t => t.date)));
  const spentBy = (p: Person, list = entries) => sum(list.filter(t => t.type === "SPENT").map(t => (t.allocation === p ? t.amount : t.allocation === "SHARED" ? t.amount / 2 : 0)));

  // The person who gets the money is the one with something to track
  const senders = (["HUSBAND", "WIFE"] as const).map(p => ({ p, list: entries.filter(t => t.type === "SENT" && t.allocation === p) }));
  const sent = senders.find(s => s.list.length) ?? senders[0];
  const receiver = partnerOf(sent.p), receiverCurrency = currencies[accountOf(receiver)];
  const got = sum(sent.list.map(t => t.received ?? t.amount)), used = spentBy(receiver);
  const categories = CATEGORIES.map(([name, emoji]) => ({ name, emoji, total: spentBy(receiver, entries.filter(t => (t.category ?? "Other") === name)) }))
    .filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  const pay = (bill: FinanceTransaction) =>
    setFinanceTransactions(financeTransactions.map(t => (t.id === bill.id ? { ...t, type: "SPENT", date: today, at: Date.now() } : t)));

  const amountOf = (t: FinanceTransaction) => {
    if (t.allocation === "SHARED") return money(t.amount, currencies.husband);
    return money(t.amount, currencies[accountOf(t.allocation)]);
  };

  const card = (person: Person) => {
    const account = accountOf(person), balance = liquidBalances[account];
    const known = !!balanceSetAt[account] || balance > 0 || financeTransactions.some(t => t.type === "SENT" && t.allocation !== person);
    return (
      <button
        key={person}
        onClick={() => setOpen(needsCurrency ? { sheet: "currency" } : { sheet: "balance", account })}
        className={cn("flex min-w-0 flex-col gap-1 rounded-3xl p-4 text-left transition-transform active:scale-95", person === "WIFE" ? "bg-blush text-berry" : "bg-mint text-leaf")}
      >
        <span className="flex items-center justify-between gap-2 text-xs font-bold">
          <span className="truncate">{nameOf(person)} has</span><Pencil aria-hidden className="h-3.5 w-3.5 shrink-0" />
        </span>
        {known
          ? <span className="break-words text-xl font-black leading-tight">{money(balance, currencies[account])}</span>
          : <span className="text-sm font-bold leading-snug">Add balance<br /><span className="text-xs font-semibold">(optional)</span></span>}
      </button>
    );
  };

  return (
    <div className="min-h-screen pb-36 text-ink">
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-4">
        <h2 className="flex items-center gap-2 text-lg font-black"><Wallet className="h-5 w-5 text-emerald-600" /> Our Money</h2>

        <section className="grid grid-cols-2 gap-3">{(["WIFE", "HUSBAND"] as const).map(card)}</section>

        <div className="grid grid-cols-2 gap-3">
          {(me === "HUSBAND" ? ["SENT", "SPENT"] as const : ["SPENT", "SENT"] as const).map((type, i) => (
            <button
              key={type}
              onClick={() => start(type)}
              className={cn("flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black transition-transform active:scale-95", i === 0 ? "bg-brand-600 text-white" : "border border-line bg-white text-brand-700")}
            >
              {type === "SENT" ? <Send className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {type === "SENT" ? "I sent money" : "I spent money"}
            </button>
          ))}
        </div>

        <section className="glass-panel flex flex-col gap-4 rounded-3xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <button onClick={() => moveMonth(-1)} aria-label="Previous month" className="flex h-10 w-10 items-center justify-center rounded-full bg-sunk text-muted-ink"><ChevronLeft className="h-5 w-5" /></button>
            <h3 className="text-base font-black">{format(parseISO(`${month}-01`), "MMMM yyyy")}</h3>
            <button onClick={() => moveMonth(1)} disabled={month >= thisMonth} aria-label="Next month" className="flex h-10 w-10 items-center justify-center rounded-full bg-sunk text-muted-ink disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-bold text-muted-ink">{nameOf(sent.p)} sent</span>
              <span className="break-words text-lg font-black text-emerald-700">{money(got, receiverCurrency)}</span>
              {got > 0 && receiverCurrency !== currencies[accountOf(sent.p)] && (
                <span className="text-xs font-semibold text-muted-ink">{money(sum(sent.list.map(t => t.amount)), currencies[accountOf(sent.p)])}</span>
              )}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-bold text-muted-ink">{nameOf(receiver)} spent</span>
              <span className="break-words text-lg font-black text-rose-600">{money(used, receiverCurrency)}</span>
            </div>
          </div>

          {got > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="h-3 overflow-hidden rounded-full bg-mint">
                <div className="h-full rounded-full bg-rose-400 transition-[width] duration-500" style={{ width: `${Math.min(100, (used / got) * 100)}%` }} />
              </div>
              <span className="text-xs font-semibold text-muted-ink">
                {used <= got ? `${money(got - used, receiverCurrency)} left from this month's money` : `${money(used - got, receiverCurrency)} more than was sent this month`}
              </span>
            </div>
          )}

          {categories.length > 0 && (
            <ul className="flex flex-col gap-2.5 border-t border-line pt-4">
              {categories.map(c => (
                <li key={c.name} className="flex items-center gap-2.5 text-sm font-bold">
                  <span aria-hidden>{c.emoji}</span><span className="w-20">{c.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-sunk"><span className="block h-full rounded-full bg-brand-400" style={{ width: `${(c.total / categories[0].total) * 100}%` }} /></span>
                  <span>{money(c.total, receiverCurrency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black">Bills to pay</h3>
            <button onClick={() => start("PENDING")} className="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-bold text-brand-700"><Plus className="h-4 w-4" /> Add bill</button>
          </div>
          {bills.map(bill => (
            <div key={bill.id} className="glass-panel flex items-center gap-3 rounded-2xl p-3">
              <button onClick={() => setOpen({ sheet: "entry", type: "PENDING", entry: bill })} className="flex min-w-0 flex-1 flex-col text-left">
                <span className="truncate text-sm font-black">{bill.name}</span>
                <span className={cn("text-xs font-semibold", bill.date && bill.date < today ? "text-rose-600" : "text-muted-ink")}>
                  {bill.date && `${bill.date < today ? "Was due" : "Due"} ${format(parseISO(bill.date), "d MMM")} · `}{bill.allocation === "SHARED" ? "Half each" : nameOf(bill.allocation)}
                </span>
              </button>
              <span className="text-sm font-black">{amountOf(bill)}</span>
              <button onClick={() => pay(bill)} className="rounded-xl bg-mint px-3 py-2 text-xs font-black text-leaf active:scale-95">Mark paid</button>
            </div>
          ))}
          {!bills.length && <p className="text-xs font-semibold text-muted-ink">No bills waiting.</p>}
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-sm font-black">Everything in {format(parseISO(`${month}-01`), "MMMM")}</h3>
          {days.map(day => (
            <div key={day} className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-muted-ink">{day === today ? "Today" : format(parseISO(day), "EEE d MMM")}</span>
              <div className="glass-panel overflow-hidden rounded-2xl">
                {entries.filter(t => t.date === day).map(t => {
                  const gift = t.type === "SENT", sender = t.allocation as Person;
                  return (
                    <button key={t.id} onClick={() => setOpen({ sheet: "entry", type: t.type, entry: t })} className="flex w-full items-center gap-3 border-b border-line p-3 text-left last:border-0 active:bg-sunk">
                      <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", gift ? "bg-mint" : "bg-sunk")}>{gift ? "💌" : emojiFor(t.category)}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-black">{gift ? `${nameOf(sender)} sent money` : t.name}</span>
                        <span className="truncate text-xs font-semibold text-muted-ink">
                          {gift ? t.name || `To ${nameOf(partnerOf(sender))}` : t.allocation === "SHARED" ? "Half each" : nameOf(t.allocation)}
                        </span>
                      </span>
                      <span className={cn("flex shrink-0 flex-col items-end text-sm font-black", gift ? "text-emerald-700" : "text-ink")}>
                        {gift ? `+${money(t.received ?? t.amount, currencies[accountOf(partnerOf(sender))])}` : amountOf(t)}
                        {gift && currencies.husband !== currencies.wife && <span className="text-xs font-semibold text-muted-ink">{amountOf(t)}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {!days.length && <p className="glass-panel rounded-2xl p-5 text-center text-sm font-semibold text-muted-ink">Nothing here yet 🌸</p>}
        </section>
      </main>

      {open?.sheet === "entry" && <EntrySheet type={open.type} entry={open.entry} onClose={close} />}
      {open?.sheet === "balance" && <BalanceSheet account={open.account} onClose={close} />}
      {open?.sheet === "currency" && <CurrencySheet onClose={close} onDone={() => setOpen(open.then ? { sheet: "entry", type: open.then } : null)} />}
    </div>
  );
}
