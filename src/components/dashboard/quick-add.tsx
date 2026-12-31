"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { CurrencySheet } from "@/components/finance/account-sheets";
import EntrySheet from "@/components/finance/entry-sheet";
import WriteJournalModal from "@/components/journal/WriteJournalModal";
import Sheet, { field, label } from "@/components/sheet";
import { useGlobal } from "@/context/GlobalContext";

type Open = "money" | "currency" | "shopping" | "todo" | "journal";

function AddSheet({ title, placeholder, onAdd, onClose, amount }: { title: string; placeholder: string; onAdd: (name: string, quantity: string) => void; onClose: () => void; amount?: boolean }) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), quantity.trim());
    onClose();
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <label className={label}>What?<input value={name} onChange={e => setName(e.target.value)} maxLength={120} autoFocus placeholder={placeholder} className={field} /></label>
        {amount && <label className={label}>How many (optional)<input value={quantity} onChange={e => setQuantity(e.target.value)} maxLength={20} placeholder="1x" className={field} /></label>}
        <button disabled={!name.trim()} className="rounded-2xl bg-candy py-3.5 text-base font-black text-white active:scale-95 disabled:opacity-40">Add</button>
      </form>
    </Sheet>
  );
}

/** Add spending, shopping, a to-do or a journal note without leaving home */
export default function QuickAdd() {
  const { activeUser, accountCurrency, pantryItems, setPantryItems, tasks, setTasks } = useGlobal();
  const [open, setOpen] = useState<Open | null>(null);
  const [added, setAdded] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(null), 2500);
    return () => clearTimeout(timer);
  }, [added]);

  const sends = activeUser === "HUSBAND";
  const needsCurrency = !accountCurrency.husband || !accountCurrency.wife;
  const buttons: [Open, string, string][] = [["money", "💸", sends ? "I sent" : "I spent"], ["shopping", "🛒", "Shopping"], ["todo", "✅", "To-do"], ["journal", "📖", "Journal"]];

  const addShopping = (name: string, quantity: string) => {
    setPantryItems([{ id: Date.now(), name, quantity: quantity || "1x", category: "Household", checked: false }, ...pantryItems]);
    setAdded("shopping");
  };
  const addTodo = (title: string) => {
    setTasks([{ id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title, urgency: "MEDIUM", category: "Home", due: format(new Date(), "yyyy-MM-dd"), completed: false, createdAt: Date.now(), assignedTo: "SHARED" }, ...tasks]);
    setAdded("todo");
  };

  return (
    <section aria-label="Quick add" className="glass-panel flex flex-col gap-3 rounded-3xl p-4 shadow-sm">
      <h3 className="text-[15px] font-black">Quick add</h3>
      <div className="grid grid-cols-4 gap-2">
        {buttons.map(([key, emoji, name]) => (
          <button key={key} onClick={() => setOpen(key === "money" && needsCurrency ? "currency" : key)} className="flex flex-col items-center gap-1 rounded-2xl bg-sunk py-2.5 text-xs font-bold active:scale-95">
            <span aria-hidden className="text-2xl">{emoji}</span>{added === key ? "Added!" : name}
          </button>
        ))}
      </div>
      {open === "currency" && <CurrencySheet onClose={close} onDone={() => setOpen("money")} />}
      {open === "money" && <EntrySheet type={sends ? "SENT" : "SPENT"} onClose={close} />}
      {open === "shopping" && <AddSheet title="Add to shopping" placeholder="Milk" amount onAdd={addShopping} onClose={close} />}
      {open === "todo" && <AddSheet title="Add a to-do" placeholder="Call the bank" onAdd={addTodo} onClose={close} />}
      {open === "journal" && <WriteJournalModal isOpen onClose={close} selectedDate={format(new Date(), "yyyy-MM-dd")} />}
    </section>
  );
}
