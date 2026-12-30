"use client";

import { useCallback, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronRight, Plus } from "lucide-react";
import Sheet, { field, label } from "@/components/sheet";
import { DeleteButton, primary } from "@/components/studio/parts";
import { DoctorVisit, HealthProfile, Workout, useGlobal } from "@/context/GlobalContext";
import { cn } from "@/lib/utils";
import { chip } from "./cycle-sheets";

type Who = "Husband" | "Wife";
type Open =
  | { sheet: "protein" } | { sheet: "workout"; id?: number } | { sheet: "details"; who: Who } | { sheet: "visit"; id?: number };
const ACTIVITIES = [["Gym", "🏋️"], ["Running", "🏃"], ["Walking", "🚶"], ["Yoga", "🧘"], ["Cycling", "🚴"], ["Swimming", "🏊"]];
const DETAILS: [Exclude<keyof HealthProfile, "notes">, string, string][] = [["height", "Height", "e.g. 165 cm"], ["weight", "Weight", "e.g. 60 kg"], ["bloodType", "Blood type", "e.g. O+"], ["allergies", "Allergies", "e.g. peanuts"]];
const NO_DETAILS: HealthProfile = { height: "", weight: "", bloodType: "", allergies: "", notes: "" };
const NO_PROTEIN = { husband: { protein: 0, proteinGoal: 150 }, wife: { protein: 0, proteinGoal: 100 } };
const dateField = cn(field, "h-[50px] appearance-none");
const row = "flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl bg-sunk px-4 py-2.5 text-left text-sm font-bold";

function Section({ title, onAdd, children }: { title: string; onAdd?: () => void; children: React.ReactNode }) {
  return (
    <section className="glass-panel flex flex-col gap-3 rounded-3xl border border-line p-5 shadow-sm">
      <div className="flex min-h-[40px] items-center justify-between">
        <h3 className="text-sm font-black">{title}</h3>
        {onAdd && <button onClick={onAdd} aria-label={`Add: ${title.slice(title.indexOf(" ") + 1)}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-candy text-white active:scale-95"><Plus className="h-5 w-5" /></button>}
      </div>
      {children}
    </section>
  );
}

function WhoPicker({ value, onChange }: { value: Who; onChange: (who: Who) => void }) {
  const { husbandName, wifeName } = useGlobal();
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Who">
      {(["Husband", "Wife"] as const).map(who => <button key={who} type="button" aria-pressed={value === who} onClick={() => onChange(who)} className={chip(value === who)}>{who === "Husband" ? husbandName : wifeName}</button>)}
    </div>
  );
}

function ProteinSheet({ me, onAdd, onReset, onClose }: { me: Who; onAdd: (who: Who, grams: number) => void; onReset: (who: Who) => void; onClose: () => void }) {
  const [who, setWho] = useState(me), [grams, setGrams] = useState("");
  const amount = Math.round(Number(grams));
  return (
    <Sheet title="Add protein" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (amount > 0) onAdd(who, amount); }}>
        <WhoPicker value={who} onChange={setWho} />
        <label className={label}>Grams<input inputMode="numeric" value={grams} onChange={e => setGrams(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="e.g. 25" className={field} /></label>
        <button disabled={!(amount > 0)} className={primary}>Add</button>
        <button type="button" onClick={() => onReset(who)} className="py-2 text-sm font-bold text-muted-ink">Start this day again from 0</button>
      </form>
    </Sheet>
  );
}

function WorkoutSheet({ workout, me, onSave, onDelete, onClose }: { workout?: Workout; me: Who; onSave: (w: Omit<Workout, "id">) => void; onDelete?: () => void; onClose: () => void }) {
  const [activity, setActivity] = useState(workout?.activity ?? "Walking"), [minutes, setMinutes] = useState(workout ? String(workout.duration) : "");
  const [who, setWho] = useState<Who>((workout?.spender as Who) ?? me), [notes, setNotes] = useState(workout?.notes ?? "");
  const ready = Number(minutes) > 0;
  return (
    <Sheet title={workout ? "Edit exercise" : "Add exercise"} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (ready) onSave({ activity, duration: Number(minutes), spender: who, notes: notes.trim() }); }}>
        <div className="flex flex-wrap gap-2">{ACTIVITIES.map(([name, emoji]) => <button key={name} type="button" aria-pressed={activity === name} onClick={() => setActivity(name)} className={chip(activity === name)}>{emoji} {name}</button>)}</div>
        <WhoPicker value={who} onChange={setWho} />
        <label className={label}>Minutes<input inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="e.g. 30" className={field} /></label>
        <label className={label}>Notes<input value={notes} onChange={e => setNotes(e.target.value)} maxLength={120} placeholder="optional" className={field} /></label>
        <button disabled={!ready} className={primary}>Save</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

function DetailsSheet({ name, profile, onSave, onClose }: { name: string; profile: HealthProfile; onSave: (p: HealthProfile) => void; onClose: () => void }) {
  const [values, setValues] = useState({ ...NO_DETAILS, ...profile });
  return (
    <Sheet title={name} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); onSave(values); }}>
        <div className="grid grid-cols-2 gap-3">
          {DETAILS.map(([key, title, example]) => <label key={key} className={label}>{title}<input value={values[key]} onChange={e => setValues({ ...values, [key]: e.target.value })} maxLength={80} placeholder={example} className={field} /></label>)}
        </div>
        <label className={label}>Notes<textarea value={values.notes} onChange={e => setValues({ ...values, notes: e.target.value })} rows={3} maxLength={500} placeholder="e.g. medicines" className={cn(field, "resize-none font-semibold")} /></label>
        <button className={primary}>Save</button>
      </form>
    </Sheet>
  );
}

function VisitSheet({ visit, me, onSave, onDelete, onClose }: { visit?: DoctorVisit; me: Who; onSave: (v: Omit<DoctorVisit, "id">) => void; onDelete?: () => void; onClose: () => void }) {
  const [v, setV] = useState({ date: visit?.date ?? format(new Date(), "yyyy-MM-dd"), doctorName: visit?.doctorName ?? "", reason: visit?.reason ?? "", notes: visit?.notes ?? "" });
  const [who, setWho] = useState<Who>((visit?.patient as Who) ?? me);
  const ready = !!v.date && !!v.doctorName.trim() && !!v.reason.trim();
  return (
    <Sheet title={visit ? "Edit visit" : "Doctor visit"} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (ready) onSave({ ...v, doctorName: v.doctorName.trim(), reason: v.reason.trim(), notes: v.notes.trim(), patient: who }); }}>
        <WhoPicker value={who} onChange={setWho} />
        <label className={label}>Date<input type="date" value={v.date} onChange={e => setV({ ...v, date: e.target.value })} className={dateField} /></label>
        <label className={label}>Doctor or clinic<input value={v.doctorName} onChange={e => setV({ ...v, doctorName: e.target.value })} maxLength={80} className={field} /></label>
        <label className={label}>What for?<input value={v.reason} onChange={e => setV({ ...v, reason: e.target.value })} maxLength={160} className={field} /></label>
        <label className={label}>Notes<textarea value={v.notes} onChange={e => setV({ ...v, notes: e.target.value })} rows={2} maxLength={500} placeholder="optional" className={cn(field, "resize-none font-semibold")} /></label>
        <button disabled={!ready} className={primary}>Save</button>
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </form>
    </Sheet>
  );
}

/** Protein, exercise, medical details and doctor visits for both of them */
export default function DailyCards() {
  const {
    activeUser, husbandName, wifeName, workoutsByDate, setWorkoutsByDate, nutritionByDate, setNutritionByDate,
    healthProfiles, setHealthProfiles, doctorVisits, setDoctorVisits, globalSelectedDate: day,
  } = useGlobal();
  const [open, setOpen] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const me: Who = activeUser === "HUSBAND" ? "Husband" : "Wife";
  const people: Who[] = me === "Wife" ? ["Wife", "Husband"] : ["Husband", "Wife"];
  const nameOf = (who: string) => (who === "Husband" ? husbandName : wifeName);
  const side = (who: Who) => (who === "Husband" ? "husband" as const : "wife" as const);
  const save = (action: () => void) => { action(); close(); };

  const food = nutritionByDate[day] || NO_PROTEIN, workouts = workoutsByDate[day] || [];
  const setProtein = (who: Who, protein: number) => setNutritionByDate({ ...nutritionByDate, [day]: { ...food, [side(who)]: { ...food[side(who)], protein } } });
  const setWorkouts = (list: Workout[]) => setWorkoutsByDate({ ...workoutsByDate, [day]: list });
  const today = format(new Date(), "yyyy-MM-dd");
  // What is coming first, then the most recent
  const visits = [...doctorVisits].sort((a, b) => (a.date >= today) !== (b.date >= today) ? (a.date >= today ? -1 : 1) : a.date >= today ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  const workout = open?.sheet === "workout" ? workouts.find(w => w.id === open.id) : undefined;
  const visit = open?.sheet === "visit" ? doctorVisits.find(v => v.id === open.id) : undefined;

  return (
    <>
      <Section title="🥚 Protein" onAdd={() => setOpen({ sheet: "protein" })}>
        {people.map(who => {
          const { protein, proteinGoal } = food[side(who)];
          return (
            <div key={who} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-3 text-sm font-bold"><span className="truncate">{nameOf(who)}</span><span className="shrink-0">{protein} of {proteinGoal} g</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-sunk"><div className={cn("h-full rounded-full", who === "Husband" ? "bg-honey-deep" : "bg-blush-deep")} style={{ width: `${Math.min(100, (protein / proteinGoal) * 100)}%` }} /></div>
            </div>
          );
        })}
      </Section>

      <Section title="🏃 Exercise" onAdd={() => setOpen({ sheet: "workout" })}>
        {workouts.map(w => (
          <button key={w.id} onClick={() => setOpen({ sheet: "workout", id: w.id })} className={row}>
            <span className="min-w-0 break-words">{ACTIVITIES.find(([name]) => name === w.activity)?.[1] ?? "💪"} {w.activity}, {w.duration} min<span className="block text-xs font-semibold text-muted-ink">{nameOf(w.spender)}{w.notes && ` · ${w.notes}`}</span></span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-ink" />
          </button>
        ))}
        {!workouts.length && <p className="text-sm font-semibold text-muted-ink">Nothing added for this day.</p>}
      </Section>

      <Section title="🩺 Medical details">
        {people.map(who => {
          const p = healthProfiles[side(who)];
          return (
            <button key={who} onClick={() => setOpen({ sheet: "details", who })} className={row}>
              <span className="min-w-0 break-words">{nameOf(who)}<span className="block text-xs font-semibold text-muted-ink">{[p?.bloodType, p?.height, p?.weight, p?.allergies && `Allergies: ${p.allergies}`].filter(Boolean).join(" · ") || "Tap to add"}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-ink" />
            </button>
          );
        })}
      </Section>

      <Section title="🏥 Doctor visits" onAdd={() => setOpen({ sheet: "visit" })}>
        {visits.map(v => (
          <button key={v.id} onClick={() => setOpen({ sheet: "visit", id: v.id })} className={row}>
            <span className="min-w-0 break-words">{v.doctorName}<span className="block text-xs font-semibold text-muted-ink">{nameOf(v.patient)} · {v.reason}</span></span>
            <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-black", v.date >= today ? "bg-mint text-leaf" : "text-muted-ink")}>{v.date ? format(parseISO(v.date), "d MMM") : ""}</span>
          </button>
        ))}
        {!visits.length && <p className="text-sm font-semibold text-muted-ink">No visits added.</p>}
      </Section>

      {open?.sheet === "protein" && <ProteinSheet me={me} onClose={close} onAdd={(who, grams) => save(() => setProtein(who, food[side(who)].protein + grams))} onReset={who => save(() => setProtein(who, 0))} />}
      {open?.sheet === "workout" && (!open.id || workout) && (
        <WorkoutSheet workout={workout} me={me} onClose={close}
          onSave={w => save(() => setWorkouts(workout ? workouts.map(x => (x.id === workout.id ? { ...x, ...w } : x)) : [...workouts, { id: Date.now(), ...w }]))}
          onDelete={workout && (() => save(() => setWorkouts(workouts.filter(x => x.id !== workout.id))))} />
      )}
      {open?.sheet === "details" && <DetailsSheet name={nameOf(open.who)} profile={healthProfiles[side(open.who)]} onClose={close} onSave={p => save(() => setHealthProfiles({ ...healthProfiles, [side(open.who)]: p }))} />}
      {open?.sheet === "visit" && (!open.id || visit) && (
        <VisitSheet visit={visit} me={me} onClose={close}
          onSave={v => save(() => setDoctorVisits(visit ? doctorVisits.map(x => (x.id === visit.id ? { ...x, ...v } : x)) : [{ id: Date.now(), ...v }, ...doctorVisits]))}
          onDelete={visit && (() => save(() => setDoctorVisits(doctorVisits.filter(x => x.id !== visit.id))))} />
      )}
    </>
  );
}
