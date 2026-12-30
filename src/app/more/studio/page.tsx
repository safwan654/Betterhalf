"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addMonths, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Header from "@/components/layout/header";
import OrderSheet from "@/components/studio/order-sheet";
import { CustomerForm, OrderForm, SessionForm, SupplyForm } from "@/components/studio/forms";
import { Card, Line, STEP_COLORS, useNow } from "@/components/studio/parts";
import { useGlobal } from "@/context/GlobalContext";
import { money } from "@/lib/money";
import {
  Customer, Order, STEPS, STEP_NAMES, STUDIO_NAME, Step, StudioItem, Supply, addItem, addOrder, changeItem, duration, emojiOf, isListed, monthTotals,
  owed, reminders, removeItem, removeOrder, running, setStep, startWork, stopWork, watchStudio, worked,
} from "@/lib/studio";
import { cn } from "@/lib/utils";

const TABS = ["Orders", "Supplies", "Customers", "Month"] as const;
type Open =
  | { sheet: "order"; id: string } | { sheet: "editOrder"; id?: string } | { sheet: "session"; id: string; index: number | null }
  | { sheet: "customer"; id?: string } | { sheet: "supply"; id?: string };

export default function Studio() {
  const { householdId, activeUser, currencies, studioOn } = useGlobal();
  const [items, setItems] = useState<StudioItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Orders");
  const [step, setStepFilter] = useState<Step | null>(null);
  const [month, setMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const [open, setOpen] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (!householdId || !studioOn) return;
    return watchStudio(householdId, list => { setItems(list); setFailed(false); }, () => setFailed(true));
  }, [householdId, studioOn]);

  const { orders, customers, supplies } = useMemo(() => {
    const of = <T extends StudioItem>(kind: T["kind"]) => (items ?? []).filter(i => i.kind === kind) as T[];
    return {
      orders: of<Order>("order").sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")),
      customers: of<Customer>("customer").sort((a, b) => a.name.localeCompare(b.name)),
      supplies: of<Supply>("supply").sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [items]);
  const now = useNow(false);

  const canEdit = activeUser === "WIFE", currency = currencies.wife, home = householdId ?? "";
  const customerOf = (order: Order) => customers.find(c => c.id === order.customerId);
  const save = (action: Promise<unknown>, then: Open | null = null) => {
    setProblem("");
    setOpen(then);
    action.catch(() => setProblem("That wasn't saved. Please try again."));
  };

  const thisMonth = format(now, "yyyy-MM");
  const totals = monthTotals(month, orders, supplies, now);
  const todo = reminders(orders, o => customerOf(o)?.name ?? "", now);
  const shown = step
    ? orders.filter(o => o.status === step).sort((a, b) => (step === "DELIVERED" ? (b.log.DELIVERED ?? 0) - (a.log.DELIVERED ?? 0) : 0))
    : orders.filter(o => o.status !== "DELIVERED");
  const ownItems = Array.from(new Set(orders.map(o => o.item).filter(name => !isListed(name))));
  const low = supplies.filter(s => s.low);
  const order = open && "id" in open && ["order", "editOrder", "session"].includes(open.sheet) ? orders.find(o => o.id === open.id) : undefined;

  const addButton = (text: string, target: Open) => canEdit && (
    <button onClick={() => setOpen(target)} className="flex items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-sm font-black text-white active:scale-95"><Plus className="h-5 w-5" /> {text}</button>
  );
  const empty = (text: string) => <p className="glass-panel rounded-2xl p-5 text-center text-sm font-semibold text-muted-ink">{text}</p>;

  if (!studioOn) {
    return (
      <div className="min-h-screen pb-36 text-ink">
        <Header />
        <main className="mx-auto max-w-md px-4 pt-4">{empty("This page isn't available.")}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36 text-ink">
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 break-words text-lg font-black">🎀 {STUDIO_NAME}</h2>
          {!canEdit && <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-muted-ink">View only</span>}
        </div>

        <div role="tablist" className="flex rounded-full border border-line bg-white p-1">
          {TABS.map(name => (
            <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={cn("min-h-[40px] flex-1 rounded-full text-xs font-bold", tab === name ? "bg-blush text-berry" : "text-muted-ink")}>{name}</button>
          ))}
        </div>

        {problem && <p role="alert" onClick={() => setProblem("")} className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-[10001] mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-xs font-semibold text-white">{problem}</p>}
        {failed && empty("The studio isn't open yet. Its new lock rules need to be published in Firebase first.")}
        {!failed && !items && empty("Opening the studio…")}

        {!failed && items && tab === "Orders" && <>
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map(s => (
              <button key={s} aria-pressed={step === s} onClick={() => setStepFilter(step === s ? null : s)} className={cn("flex flex-col items-center rounded-2xl py-2.5 text-xs font-bold", STEP_COLORS[s], step === s && "ring-2 ring-brand-600")}>
                <span className="text-xl font-black leading-tight">{orders.filter(o => o.status === s).length}</span>{STEP_NAMES[s]}
              </button>
            ))}
          </div>
          {todo.length > 0 && (
            <Card title="⏰ Reminders" className="border-rose-200 bg-rose-100">
              {todo.map((r, i) => <button key={i} onClick={() => setOpen({ sheet: "order", id: r.id })} className="py-1 text-left text-sm font-semibold">{r.text}</button>)}
            </Card>
          )}
          {addButton("New order", { sheet: "editOrder" })}
          {shown.map(o => {
            const time = worked(o.sessions, now);
            return (
              <button key={o.id} onClick={() => setOpen({ sheet: "order", id: o.id })} className="glass-panel flex flex-col gap-2.5 rounded-2xl p-3.5 text-left active:scale-[0.98]">
                <span className="flex w-full items-center gap-3">
                  <span aria-hidden className="text-2xl">{emojiOf(o.item)}</span>
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-sm font-black">{o.item}</span><span className="truncate text-xs font-semibold text-muted-ink">{customerOf(o) ? `for ${customerOf(o)!.name}` : "No customer chosen"}</span></span>
                  <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-black", STEP_COLORS[o.status])}>{STEP_NAMES[o.status]}</span>
                </span>
                {o.status !== "DELIVERED" && o.tasks.length > 0 && (
                  <span className="flex w-full items-center gap-2 text-xs font-bold text-muted-ink">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-sunk"><span className="block h-full rounded-full bg-emerald-400" style={{ width: `${(o.tasks.filter(t => t.done).length / o.tasks.length) * 100}%` }} /></span>
                    {o.tasks.filter(t => t.done).length} of {o.tasks.length}
                  </span>
                )}
                <span className="flex w-full justify-between gap-2 text-xs font-semibold text-muted-ink">
                  <span>{o.due ? `Needed by ${format(parseISO(o.due), "EEE d MMM")}` : "No date yet"}</span>
                  <span className={cn(running(o) && "font-black text-rose-600")}>
                    {running(o) ? "Working now" : (o.status === "READY" || o.status === "DELIVERED") && owed(o) > 0 ? `${money(owed(o), currency)} to collect` : time ? `${duration(time)} worked` : "Not started"}
                  </span>
                </span>
              </button>
            );
          })}
          {!shown.length && empty(step ? `Nothing in ${STEP_NAMES[step]}.` : "No open orders 🌸")}
        </>}

        {!failed && items && tab === "Supplies" && <>
          {addButton("Item bought", { sheet: "supply" })}
          {low.length > 0 && <Card title="🛒 Running low" className="border-amber-200 bg-amber-100"><p className="text-sm font-semibold">{low.map(s => s.name).join(", ")}</p></Card>}
          {supplies.map(s => (
            <button key={s.id} disabled={!canEdit} onClick={() => setOpen({ sheet: "supply", id: s.id })} className="glass-panel rounded-2xl p-3.5 text-left">
              <Line name={<span className="font-black">{s.name}{s.quantity && ` × ${s.quantity}`}</span>} value={money(s.cost, currency)} />
              <span className="text-xs font-semibold text-muted-ink">{format(parseISO(s.date), "d MMM yyyy")}{s.low && " · running low"}</span>
            </button>
          ))}
          {!supplies.length && empty("Nothing bought yet 🌸")}
        </>}

        {!failed && items && tab === "Customers" && <>
          {addButton("New customer", { sheet: "customer" })}
          {customers.map(c => {
            const theirs = orders.filter(o => o.customerId === c.id);
            return (
              <button key={c.id} disabled={!canEdit} onClick={() => setOpen({ sheet: "customer", id: c.id })} className="glass-panel flex flex-col gap-0.5 rounded-2xl p-3.5 text-left text-xs font-semibold text-muted-ink">
                <span className="text-sm font-black text-ink">{c.name}</span>
                <span className="break-words">{[c.instagram && `@${c.instagram}`, c.phone].filter(Boolean).join(" · ")}</span>
                {c.address && <span className="whitespace-pre-wrap break-words">{c.address}</span>}
                {c.notes && <span className="whitespace-pre-wrap break-words">{c.notes}</span>}
                <span className="font-bold text-brand-700">{theirs.length ? `${theirs.length} ${theirs.length === 1 ? "order" : "orders"}: ${theirs.map(o => o.item).join(", ")}` : "No orders yet"}</span>
              </button>
            );
          })}
          {!customers.length && empty("No customers yet 🌸")}
        </>}

        {!failed && items && tab === "Month" && <>
          <div className="flex items-center justify-between">
            <button onClick={() => setMonth(format(addMonths(parseISO(`${month}-01`), -1), "yyyy-MM"))} aria-label="Previous month" className="flex h-10 w-10 items-center justify-center rounded-full bg-white"><ChevronLeft className="h-5 w-5" /></button>
            <h3 className="text-base font-black">{format(parseISO(`${month}-01`), "MMMM yyyy")}</h3>
            <button onClick={() => setMonth(format(addMonths(parseISO(`${month}-01`), 1), "yyyy-MM"))} disabled={month >= thisMonth} aria-label="Next month" className="flex h-10 w-10 items-center justify-center rounded-full bg-white disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
            {([["Orders finished", String(totals.done.length), "bg-mint text-leaf"], ["Worked", duration(totals.time), "bg-candy text-cocoa"], ["Profit", money(totals.profit, currency), "bg-blush text-berry"]] as const).map(([name, value, color]) => (
              <div key={name} className={cn("flex min-w-0 flex-col justify-center rounded-2xl px-1 py-3", color)}><span className="break-words text-lg font-black leading-tight">{value}</span>{name}</div>
            ))}
          </div>
          <Card>
            <Line name="Sales from finished orders" value={money(totals.sales, currency)} />
            <Line name="Supplies bought" value={money(totals.spent, currency)} />
            {totals.perHour !== null && <Line name="Earned per hour" value={money(Math.round(totals.perHour), currency)} />}
            <p className="text-xs font-semibold text-muted-ink">Profit is sales minus everything bought this month, even if it&apos;s for later orders.</p>
          </Card>
          {totals.best.length > 0 && <Card title="Best sellers">{totals.best.map(([name, count]) => <Line key={name} name={`${emojiOf(name)} ${name}`} value={count} />)}</Card>}
          {totals.bought.length > 0 && <Card title={`🛍️ ${totals.bought.length} ${totals.bought.length === 1 ? "item" : "items"} bought`}>{totals.bought.map(s => <Line key={s.id} name={`${s.name}${s.quantity && ` × ${s.quantity}`}`} value={money(s.cost, currency)} />)}</Card>}
        </>}
      </main>

      {open?.sheet === "order" && order && (
        <OrderSheet
          household={home} order={order} customer={customerOf(order)} currency={currency} canEdit={canEdit} onClose={close}
          onStart={() => save(startWork(home, order, orders), open)} onStop={() => save(stopWork(home, order), open)}
          onStep={s => save(setStep(home, order, s), open)}
          onTasks={tasks => save(changeItem(home, order.id, { tasks }), open)} onProblem={setProblem}
          onEdit={() => setOpen({ sheet: "editOrder", id: order.id })} onSession={index => setOpen({ sheet: "session", id: order.id, index })}
        />
      )}
      {canEdit && open?.sheet === "editOrder" && (!open.id || order) && (
        <OrderForm
          order={order} customers={customers} ownItems={ownItems} currency={currency} onClose={() => setOpen(order ? { sheet: "order", id: order.id } : null)}
          onSave={({ status, sessions, log, ...values }, newCustomer) => {
            if (!order) return save(addOrder(home, { ...values, status, sessions, log }, newCustomer));
            if (!newCustomer) return save(changeItem(home, order.id, values), { sheet: "order", id: order.id });
            save(addItem(home, newCustomer).then(added => changeItem(home, order.id, { ...values, customerId: added.id })), { sheet: "order", id: order.id });
          }}
          onDelete={order && (() => save(removeOrder(home, order.id)))}
        />
      )}
      {canEdit && open?.sheet === "session" && order && (() => {
        const { index } = open, back: Open = { sheet: "order", id: order.id };
        const others = order.sessions.filter((_, i) => i !== index);
        return (
          <SessionForm
            session={index === null ? undefined : order.sessions[index]} onClose={() => setOpen(back)}
            onSave={s => save(changeItem(home, order.id, { sessions: [...others, s].sort((a, b) => a.start - b.start) }), back)}
            onDelete={index === null ? undefined : () => save(changeItem(home, order.id, { sessions: others }), back)}
          />
        );
      })()}
      {canEdit && open?.sheet === "customer" && (
        <CustomerForm
          customer={customers.find(c => c.id === open.id)} onClose={close}
          onSave={c => save(open.id ? changeItem(home, open.id, c) : addItem(home, c))}
          onDelete={open.id && !orders.some(o => o.customerId === open.id) ? () => save(removeItem(home, open.id!)) : undefined}
        />
      )}
      {canEdit && open?.sheet === "supply" && (
        <SupplyForm
          supply={supplies.find(s => s.id === open.id)} currency={currency} onClose={close}
          onSave={s => save(open.id ? changeItem(home, open.id, s) : addItem(home, s))}
          onDelete={open.id ? () => save(removeItem(home, open.id!)) : undefined}
        />
      )}
    </div>
  );
}
