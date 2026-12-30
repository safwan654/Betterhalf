"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { field } from "@/components/sheet";
import { Task } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { Card } from "./parts";

export default function Checklist({ tasks, canEdit, onChange }: { tasks: Task[]; canEdit: boolean; onChange: (tasks: Task[]) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    onChange([...tasks, { text: text.trim(), done: false }]);
    setText("");
  };
  if (!canEdit && !tasks.length) return null;
  return (
    <Card title={`Checklist${tasks.length ? ` · ${tasks.filter(t => t.done).length} of ${tasks.length}` : ""}`}>
      {tasks.map((task, i) => (
        <div key={i} className="flex items-center gap-1">
          <button role="checkbox" aria-checked={task.done} disabled={!canEdit} onClick={() => onChange(tasks.map((t, k) => (k === i ? { ...t, done: !t.done } : t)))}
            className="flex min-h-[40px] min-w-0 flex-1 items-center gap-3 text-left text-sm font-bold">
            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", task.done ? "border-transparent bg-mint text-leaf" : "border-line")}>{task.done && <Check className="h-4 w-4" strokeWidth={3} />}</span>
            <span className={cn("min-w-0 break-words", task.done && "text-muted-ink line-through")}>{task.text}</span>
          </button>
          {canEdit && !task.done && <button aria-label={`Remove ${task.text}`} onClick={() => onChange(tasks.filter((_, k) => k !== i))} className="flex h-10 w-10 shrink-0 items-center justify-center text-muted-ink"><X className="h-4 w-4" /></button>}
        </div>
      ))}
      {canEdit && (
        <form onSubmit={e => { e.preventDefault(); add(); }} className="flex items-center gap-2">
          <input aria-label="Add a step" value={text} onChange={e => setText(e.target.value)} maxLength={80} placeholder="Add a step" className={cn(field, "min-w-0 flex-1")} />
          <button aria-label="Add step" disabled={!text.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-candy text-cocoa disabled:opacity-40"><Plus className="h-5 w-5" /></button>
        </form>
      )}
    </Card>
  );
}
