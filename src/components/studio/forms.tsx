"use client";

import { useState } from "react";
import { format } from "date-fns";
import Sheet, { AmountInput, field, label, readAmount } from "@/components/sheet";
import { CRAFTS, Customer, Order, Session, Supply, checklistFor, emojiOf } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { DeleteButton, primary } from "./parts";

type Values<T> = Omit<T, "id">;
const OTHER = "Something else";
const amountText = (n?: number) => (n ? String(n) : "");
const today = () => format(new Date(), "yyyy-MM-dd");
const dateField = cn(field, "h-[50px] appearance-none");

export function OrderForm({ order, customers, ownItems, currency, onSave, onDelete, onClose }: {
  order?: Order; customers: Customer[]; ownItems: string[]; currency: string;
  onSave: (order: Values<Order>, newCustomer?: Values<Customer>) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [item, setItem] = useState(order?.item ?? "");
  const [ownName, setOwnName] = useState("");
  const [customerId, setCustomerId] = useState(order?.customerId ?? (customers.length ? "" : "new"));
  const [name, setName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [due, setDue] = useState(order?.due ?? "");
  const [details, setDetails] = useState(order?.details ?? "");
  const [price, setPrice] = useState(amountText(order?.price));
  const [paid, setPaid] = useState(amountText(order?.paid));
  const [cost, setCost] = useState(amountText(order?.cost));
  const other = item === OTHER, made = other ? ownName.trim() : item;
  const ready = !!made && (customerId !== "new" || !!name.trim());

  const save = () => ready && onSave(
    {
      kind: "order", item: made, details: details.trim(), customerId: customerId === "new" ? "" : customerId, due,
      price: readAmount(price), paid: readAmount(paid), cost: readAmount(cost),
      status: order?.status ?? "BOOKED", sessions: order?.sessions ?? [],
      // A different item gets its own list, unless she has already ticked something
      tasks: order && (order.item === made || order.tasks.some(t => t.done)) ? order.tasks : checklistFor(made), log: order?.log ?? { BOOKED: Date.now() },
    },
    customerId === "new" ? { kind: "customer", name: name.trim(), instagram: instagram.trim().replace(/^@/, ""), phone: "", address: "", notes: "" } : undefined,
  );

  return (
    <Sheet title={order ? "Edit order" : "New order"} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-1.5 text-xs font-bold text-muted-ink">What is it?</legend>
          <div className="grid grid-cols-3 gap-2">
            {[...CRAFTS.slice(0, -1).map(([title]) => title), ...ownItems, OTHER].map(title => (
              <button key={title} type="button" aria-pressed={item === title} onClick={() => setItem(title)}
                className={cn("flex flex-col items-center gap-0.5 rounded-2xl border px-1 py-2 text-center text-xs font-bold leading-tight", item === title ? "border-brand-400 bg-candy text-white" : "border-line bg-sunk text-muted-ink")}>
                <span aria-hidden className="text-lg">{emojiOf(title)}</span><span className="max-w-full break-words">{title}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {other && <label className={label}>Name of the item<input value={ownName} onChange={e => setOwnName(e.target.value)} maxLength={40} placeholder="e.g. Resin keychain" className={field} /></label>}
        <label className={label}>
          Who is it for?
          <select value={customerId} onChange={e => setCustomerId(e.target.value)} className={field}>
            <option value="">Not chosen yet</option>
            <option value="new">+ New customer</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {customerId === "new" && (
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Customer name<input value={name} onChange={e => setName(e.target.value)} maxLength={60} className={field} /></label>
            <label className={label}>Instagram<input value={instagram} onChange={e => setInstagram(e.target.value)} maxLength={60} placeholder="optional" autoCapitalize="none" autoCorrect="off" className={field} /></label>
          </div>
        )}
        <label className={label}>Needed by<input type="date" value={due} onChange={e => setDue(e.target.value)} className={dateField} /></label>
        <label className={label}>
          Details
          <textarea value={details} onChange={e => setDetails(e.target.value)} rows={3} maxLength={1000} placeholder="Names, colours, dates, message" className={cn(field, "resize-none font-semibold")} />
        </label>
        <label className={label}>Price<AmountInput currency={currency} value={price} onChange={setPrice} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Paid so far<AmountInput currency={currency} value={paid} onChange={setPaid} /></label>
          <label className={label}>Supplies cost<AmountInput currency={currency} value={cost} onChange={setCost} /></label>
        </div>
        <button disabled={!ready} className={primary}>{order ? "Save changes" : "Save order"}</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

export function CustomerForm({ customer, onSave, onDelete, onClose }: {
  customer?: Customer; onSave: (customer: Values<Customer>) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [v, setV] = useState({ name: customer?.name ?? "", instagram: customer?.instagram ?? "", phone: customer?.phone ?? "", address: customer?.address ?? "", notes: customer?.notes ?? "" });
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value });
  return (
    <Sheet title={customer ? "Edit customer" : "New customer"} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (v.name.trim()) onSave({ kind: "customer", ...v, name: v.name.trim(), instagram: v.instagram.trim().replace(/^@/, "") }); }}>
        <label className={label}>Customer name<input value={v.name} onChange={set("name")} maxLength={60} className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Instagram<input value={v.instagram} onChange={set("instagram")} maxLength={60} autoCapitalize="none" autoCorrect="off" className={field} /></label>
          <label className={label}>Phone<input type="tel" value={v.phone} onChange={set("phone")} maxLength={30} className={field} /></label>
        </div>
        <label className={label}>Address<textarea value={v.address} onChange={set("address")} rows={2} maxLength={400} className={cn(field, "resize-none font-semibold")} /></label>
        <label className={label}>Notes<textarea value={v.notes} onChange={set("notes")} rows={2} maxLength={500} className={cn(field, "resize-none font-semibold")} /></label>
        <button disabled={!v.name.trim()} className={primary}>Save customer</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

export function SupplyForm({ supply, currency, onSave, onDelete, onClose }: {
  supply?: Supply; currency: string; onSave: (supply: Values<Supply>) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [name, setName] = useState(supply?.name ?? "");
  const [quantity, setQuantity] = useState(supply?.quantity ?? "");
  const [cost, setCost] = useState(amountText(supply?.cost));
  const [date, setDate] = useState(supply?.date ?? today());
  const [low, setLow] = useState(supply?.low ?? false);
  const ready = !!name.trim() && !!date;
  return (
    <Sheet title={supply ? "Edit item" : "Item bought"} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (ready) onSave({ kind: "supply", name: name.trim(), quantity: quantity.trim(), cost: readAmount(cost), date, low }); }}>
        <label className={label}>What did you buy?<input value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder="e.g. Satin ribbon" className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>How many<input value={quantity} onChange={e => setQuantity(e.target.value)} maxLength={20} placeholder="e.g. 6 or 2 m" className={field} /></label>
          <label className={label}>Bought on<input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} className={dateField} /></label>
        </div>
        <label className={label}>Total cost<AmountInput currency={currency} value={cost} onChange={setCost} /></label>
        <label className="flex min-h-[44px] items-center gap-3 text-sm font-bold"><input type="checkbox" checked={low} onChange={e => setLow(e.target.checked)} className="h-5 w-5 accent-brand-600" /> Running low, buy again</label>
        <button disabled={!ready} className={primary}>Save item</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

const local = (ms: number) => format(ms, "yyyy-MM-dd'T'HH:mm");
/** Fix a session she forgot to start or stop. Without one, adds time worked earlier. */
export function SessionForm({ session, onSave, onDelete, onClose }: {
  session?: Session; onSave: (session: Session) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [start, setStart] = useState(local(session?.start ?? Date.now() - 3600000));
  const [end, setEnd] = useState(local(session?.end ?? Date.now()));
  const from = new Date(start).getTime(), to = new Date(end).getTime();
  const ready = to > from && to <= Date.now() + 60000;
  return (
    <Sheet title={session ? "Fix work time" : "Add work time"} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (ready) onSave({ start: from, end: to }); }}>
        <label className={label}>Started<input type="datetime-local" value={start} onChange={e => setStart(e.target.value)} className={dateField} /></label>
        <label className={label}>Stopped<input type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} className={dateField} /></label>
        {!ready && <p className="text-xs font-bold text-rose-600">The stop time must be after the start, and not in the future.</p>}
        <button disabled={!ready} className={primary}>Save time</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}
