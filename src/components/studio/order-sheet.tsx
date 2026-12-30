"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Pause, Pencil, Play, Plus } from "lucide-react";
import Sheet from "@/components/sheet";
import { money, round } from "@/lib/money";
import { Customer, Order, STEPS, STEP_NAMES, Step, Task, duration, emojiOf, messageFor, owed, running, worked } from "@/lib/studio";
import { cn } from "@/lib/utils";
import Checklist from "./checklist";
import OrderPhotos from "./order-photos";
import { Card, Hearts, Line, STEP_COLORS, useNow } from "./parts";

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function OrderSheet({ household, order, customer, currency, canEdit, onStart, onStop, onStep, onEdit, onSession, onTasks, onProblem, onClose }: {
  household: string; order: Order; customer?: Customer; currency: string; canEdit: boolean;
  onStart: () => void; onStop: () => void; onStep: (step: Step) => void; onEdit: () => void; onSession: (index: number | null) => void;
  onTasks: (tasks: Task[]) => void; onProblem: (text: string) => void; onClose: () => void;
}) {
  const session = running(order), now = useNow(!!session);
  const [copied, setCopied] = useState(false);
  const [party, setParty] = useState(0);
  const step = (to: Step) => {
    if (to === "READY" || to === "DELIVERED") setParty(n => n + 1);
    setCopied(false);
    onStep(to);
  };
  const copy = () => navigator.clipboard.writeText(messageFor(order, customer?.name ?? "", currency))
    .then(() => setCopied(true), () => onProblem("The message couldn't be copied. Please try again."));
  const next = STEPS[STEPS.indexOf(order.status) + 1];

  return (
    <Sheet title={`${emojiOf(order.item)} ${order.item}`} onClose={onClose}>
      {party > 0 && <Hearts key={party} />}
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-bold">
          {customer?.name ?? "No customer chosen"}
          {customer?.instagram && <> · <a className="text-brand-600 underline" target="_blank" rel="noreferrer" href={`https://www.instagram.com/${encodeURIComponent(customer.instagram)}/`}>@{customer.instagram}</a></>}
        </p>
        {order.due && <p className="text-sm font-semibold text-muted-ink">Needed by {format(parseISO(order.due), "EEEE d MMMM")}</p>}
        {order.details && <p className="whitespace-pre-wrap break-words text-sm font-semibold">{order.details}</p>}
      </div>

      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Progress">
        {STEPS.map(s => (
          <button key={s} disabled={!canEdit} aria-pressed={order.status === s} onClick={() => s !== order.status && step(s)}
            className={cn("flex min-h-[52px] flex-col items-center justify-center rounded-2xl text-xs font-black", order.status === s ? STEP_COLORS[s] : "bg-sunk text-muted-ink")}>
            {STEP_NAMES[s]}
            {order.log[s] && <span className="text-[11px] font-semibold">{format(order.log[s]!, "d MMM")}</span>}
          </button>
        ))}
      </div>

      <Card className={cn("items-center text-center", session && "border-rose-200 bg-rose-100")}>
        {session && <><span className="text-xs font-bold text-muted-ink">Working now</span><span className="text-4xl font-black tabular-nums">{clock(now - session.start)}</span></>}
        <span className="text-sm font-bold">Total on this order: {duration(worked(order.sessions, now))}</span>
        {canEdit && (session
          ? <button onClick={onStop} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3.5 text-base font-black text-white active:scale-95"><Pause className="h-5 w-5" /> Stop work</button>
          : order.status !== "DELIVERED" && <button onClick={onStart} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white active:scale-95"><Play className="h-5 w-5" /> Start work</button>)}
      </Card>

      <Checklist tasks={order.tasks} canEdit={canEdit} onChange={onTasks} />
      <OrderPhotos household={household} orderId={order.id} canEdit={canEdit} onProblem={onProblem} />

      <Card title="Work log">
        {order.sessions.map((s, index) => ({ s, index })).sort((a, b) => b.s.start - a.s.start).map(({ s, index }) => (
          <button key={index} disabled={!canEdit} onClick={() => onSession(index)} aria-label={`Fix ${format(s.start, "EEE d MMM h:mm a")}`} className="py-1 text-left">
            <Line name={`${format(s.start, "EEE d MMM, h:mm a")}${s.end ? ` to ${format(s.end, "h:mm a")}` : ""}`} value={s.end ? duration(s.end - s.start) : "now"} />
          </button>
        ))}
        {!order.sessions.length && <p className="text-xs font-semibold text-muted-ink">No work logged yet.</p>}
        {canEdit && <button onClick={() => onSession(null)} className="flex items-center gap-1 self-start py-2 text-xs font-bold text-brand-700"><Plus className="h-4 w-4" /> Add time by hand</button>}
      </Card>

      <Card title="Money">
        <Line name="Price" value={money(order.price, currency)} />
        <Line name="Paid so far" value={money(order.paid, currency)} />
        {owed(order) > 0 && <Line name="Still to collect" value={money(owed(order), currency)} className="text-rose-600" />}
        <Line name="Supplies cost" value={money(order.cost, currency)} />
        <Line name="Profit on this order" value={money(round(order.price - order.cost), currency)} className="border-t border-line pt-2 text-emerald-700" />
      </Card>

      {canEdit && (
        <button onClick={copy} className="rounded-2xl bg-blush py-3.5 text-sm font-black text-berry active:scale-95">
          {copied ? "Copied! Paste it in Instagram 💕" : "💌 Copy a message for the customer"}
        </button>
      )}
      {canEdit && (
        <div className="flex gap-2">
          <button onClick={onEdit} className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-line py-3.5 text-sm font-black text-brand-700"><Pencil className="h-4 w-4" /> Edit order</button>
          {next && <button onClick={() => step(next)} className={cn("flex-1 rounded-2xl py-3.5 text-sm font-black active:scale-95", STEP_COLORS[next])}>Mark as {STEP_NAMES[next].toLowerCase()}</button>}
        </div>
      )}
    </Sheet>
  );
}
