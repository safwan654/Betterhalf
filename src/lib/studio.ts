import { addDays, format, parseISO } from "date-fns";
import { addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, query, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { money, round } from "@/lib/money";

export const STUDIO_NAME = "Shahna's Studio";

// What she makes, from her page and Instagram, and the most days it takes.
// Her page gives no days for the ones marked ~, so those are a guess.
export const CRAFTS = [
  ["3D Hoop Calendar", "🪡", 6], ["Kids Gift Hamper", "🧸", 5], ["Kids Trunk Box", "🎀", 5], ["Luxury Gift Box", "🎁", 5],
  ["Engagement Box", "💍", 7], ["Islamic Gift Box", "🌙", 5], ["Explosion Box", "🎉", 6], ["KitKat Bouquet", "🍫", 3],
  ["Kinder Joy Bouquet", "🥚", 3], ["Polaroid Bouquet", "📸", 4], ["Mini Car Frame", "🏎️", 5], ["Calligraphy Frame", "🖼️", 3],
  ["Tuck-in Cards", "💌", 3],
  // ~
  ["Car Hamper", "🚗", 5], ["Photo Collage Frame", "🏞️", 3], ["Makeup Bouquet", "💄", 3],
  ["Bridal Bouquet", "💐", 4], ["Nikah Certificate", "📜", 5], ["Wedding Invite", "💒", 5],
  ["Clear Box Hamper", "🛍️", 5], ["Rose Bouquet", "🌹", 3],
  ["Something else", "✨", 5],
] as const;
// What goes into each one, from her own page
const TO_MAKE: Record<string, string[]> = {
  "3D Hoop Calendar": ["Name lettering", "Doll and tulle dress", "Calendar with the date", "Flowers and leaves"],
  "Kids Gift Hamper": ["Name plate", "Teddy bear", "Treats and jar", "Framed photo"],
  "Kids Trunk Box": ["Framed photo", "Night light", "Stationery and bottle", "Treats"],
  "Luxury Gift Box": ["Tray and clear lid", "Name topper and bow", "Gift inside", "Chocolates and roses"],
  "Engagement Box": ["Acrylic lettering", "Tray and clear lid", "Chocolate swing", "Flower box"],
  "Islamic Gift Box": ["Acrylic lettering", "Prayer mat", "Prayer beads", "Bookmark"],
  "Explosion Box": ["Print photos", "Make the layers", "Decorate", "Close the lid"],
  "KitKat Bouquet": ["Arrange KitKats", "Add roses", "Wrap", "Ribbon bow"],
  "Kinder Joy Bouquet": ["Arrange the eggs", "Add roses", "Wrap", "Ribbon bow"],
  "Polaroid Bouquet": ["Print polaroids", "Arrange chocolates", "Add roses", "Wrap and bow"],
  "Mini Car Frame": ["Print the poster", "Fix the car", "Close the frame", "Gift box"],
  "Calligraphy Frame": ["Portrait", "Calligraphy", "Frame it"],
  "Car Hamper": ["Car frame", "Chocolates", "Clear bag or box", "Ribbon bow"],
  "Photo Collage Frame": ["Get the photos", "Design with the name", "Print", "Frame it"],
  "Makeup Bouquet": ["Buy the makeup", "Arrange it", "Add flowers", "Wrap and bow"],
  "Bridal Bouquet": ["Flowers", "Pearls and gold beads", "Ribbon handle"],
  "Nikah Certificate": ["Names and date", "Print", "Beads and flowers", "Frame it"],
  "Wedding Invite": ["Names, date and place", "Design approved", "Lettering", "Pack safely"],
  "Clear Box Hamper": ["Gifts inside", "Chocolates", "Name or message topper", "Ribbon bow"],
  "Rose Bouquet": ["Roses", "Wrap", "Ribbon bow"],
  "Tuck-in Cards": ["Write the cards", "Wax seals", "Pack"],
};
export interface Task { text: string; done: boolean; }
export const checklistFor = (item: string): Task[] => (TO_MAKE[item] ?? []).map(text => ({ text, done: false }));
export const isListed = (item: string) => CRAFTS.some(([name]) => name === item);

const craft = (item: string) => CRAFTS.find(([name]) => name === item) ?? CRAFTS[CRAFTS.length - 1];
export const emojiOf = (item: string) => craft(item)[1];

export const STEPS = ["BOOKED", "MAKING", "READY", "DELIVERED"] as const;
export type Step = (typeof STEPS)[number];
export const STEP_NAMES: Record<Step, string> = { BOOKED: "Booked", MAKING: "Making", READY: "Ready", DELIVERED: "Delivered" };

/** Milliseconds. `end` is null while she is working. */
export interface Session { start: number; end: number | null; }
export interface Order {
  id: string; kind: "order"; item: string; details: string; customerId: string; status: Step; due: string;
  price: number; paid: number; cost: number; sessions: Session[]; tasks: Task[];
  /** When it reached each step */
  log: Partial<Record<Step, number>>;
}
export interface Customer { id: string; kind: "customer"; name: string; instagram: string; phone: string; address: string; notes: string; }
export interface Supply { id: string; kind: "supply"; name: string; quantity: string; cost: number; date: string; low: boolean; }
export type StudioItem = Order | Customer | Supply;
/** Kept apart from the order, so the list stays quick to open */
export type PhotoKind = "idea" | "finished";
export type Photos = Partial<Record<PhotoKind, string>>;
type New<T> = T extends unknown ? Omit<T, "id"> : never;

const studioOf = (household: string) => collection(db, "households", household, "studio");
const itemOf = (household: string, id: string) => doc(studioOf(household), id);

export const watchStudio = (household: string, onChange: (items: StudioItem[]) => void, onError: () => void) =>
  onSnapshot(query(studioOf(household), where("kind", "in", ["order", "customer", "supply"])), snap => onChange(snap.docs.map(d => ({ ...d.data(), id: d.id }) as StudioItem)), onError);

export const watchOpenOrders = (household: string, onChange: (orders: Order[]) => void) =>
  onSnapshot(query(studioOf(household), where("status", "in", ["BOOKED", "MAKING", "READY"])),
    snap => onChange(snap.docs.map(d => ({ ...d.data(), id: d.id }) as Order)), () => onChange([]));

export const addItem = (household: string, item: New<StudioItem>) => addDoc(studioOf(household), item);
export const changeItem = (household: string, id: string, changes: Partial<Order> | Partial<Customer> | Partial<Supply>) =>
  updateDoc(itemOf(household, id), changes as Record<string, unknown>);
export const removeItem = (household: string, id: string) => deleteDoc(itemOf(household, id));

const photosOf = (household: string, orderId: string) => itemOf(household, `${orderId}_photos`);
export const watchPhotos = (household: string, orderId: string, onChange: (photos: Photos) => void) =>
  onSnapshot(photosOf(household, orderId), snap => onChange(snap.data() ?? {}), () => {});
export const savePhoto = (household: string, orderId: string, kind: PhotoKind, photo: string | null) =>
  setDoc(photosOf(household, orderId), { kind: "photos", [kind]: photo ?? deleteField() }, { merge: true });
export function removeOrder(household: string, id: string) {
  const batch = writeBatch(db);
  batch.delete(itemOf(household, id));
  batch.delete(photosOf(household, id));
  return batch.commit();
}

/** A new customer and their order are saved together, or not at all. */
export function addOrder(household: string, order: New<Order>, newCustomer?: New<Customer>) {
  const batch = writeBatch(db);
  const customer = newCustomer ? doc(studioOf(household)) : null;
  if (customer && newCustomer) batch.set(customer, newCustomer);
  batch.set(doc(studioOf(household)), { ...order, customerId: customer?.id ?? order.customerId });
  return batch.commit();
}

export const running = (order: Order) => order.sessions.find(s => s.end === null);
const stopped = (order: Order, now: number) => order.sessions.map(s => (s.end === null ? { ...s, end: Math.max(s.start, now) } : s));

/** She can only work on one thing at a time, so starting one stops any other. */
export function startWork(household: string, order: Order, orders: Order[], now = Date.now()) {
  const batch = writeBatch(db);
  for (const other of orders) {
    if (other.id !== order.id && running(other)) batch.update(itemOf(household, other.id), { sessions: stopped(other, now) });
  }
  batch.update(itemOf(household, order.id), {
    sessions: [...stopped(order, now), { start: now, end: null }],
    ...(order.status === "MAKING" ? {} : moveTo(order, "MAKING", now)),
  });
  return batch.commit();
}
export const stopWork = (household: string, order: Order, now = Date.now()) =>
  changeItem(household, order.id, { sessions: stopped(order, now) });

function moveTo(order: Order, status: Step, now: number): Pick<Order, "status" | "log"> {
  // Going back a step clears the later dates, so the log stays true
  const kept = Object.fromEntries(STEPS.slice(0, STEPS.indexOf(status)).filter(s => order.log[s]).map(s => [s, order.log[s]]));
  return { status, log: { ...kept, [status]: order.log[status] ?? now } };
}
export const setStep = (household: string, order: Order, status: Step, now = Date.now()) =>
  changeItem(household, order.id, { ...moveTo(order, status, now), ...(status === "MAKING" ? {} : { sessions: stopped(order, now) }) });

export const worked = (sessions: Session[], now: number) => sessions.reduce((ms, s) => ms + Math.max(0, (s.end ?? now) - s.start), 0);
export function duration(ms: number) {
  const minutes = Math.round(ms / 60000), hours = Math.floor(minutes / 60);
  return hours ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
}

export const owed = (order: Order) => round(Math.max(0, order.price - order.paid));
export const startBy = (order: Order) => (order.due ? format(addDays(parseISO(order.due), -craft(order.item)[2]), "yyyy-MM-dd") : "");

/** A message for the customer, for her to paste into Instagram */
export function messageFor(order: Order, name: string, currency: string) {
  const hello = `Hi${name ? ` ${name}` : ""}! 🌸`, item = `${order.item} ${emojiOf(order.item)}`;
  const due = order.due ? ` It will be ready by ${format(parseISO(order.due), "d MMMM")}.` : "";
  const balance = owed(order) > 0 ? ` The balance is ${money(owed(order), currency)}.` : "";
  return {
    BOOKED: `${hello} Your order for ${item} is booked.${due}${balance} Thank you 💕`,
    MAKING: `${hello} I've started making your ${item}.${due} 💕`,
    READY: `${hello} Your ${item} is ready!${balance} 🎁`,
    DELIVERED: `${hello} I hope you love your ${item}. Thank you for choosing Hevenly Handmade 💕`,
  }[order.status];
}

const LONG_SESSION = 5 * 3600000;
/** What needs her attention, most urgent first */
export function reminders(orders: Order[], nameOf: (order: Order) => string, now = Date.now()) {
  const today = format(now, "yyyy-MM-dd"), soon = format(addDays(now, 2), "yyyy-MM-dd"), tomorrow = format(addDays(now, 1), "yyyy-MM-dd");
  const day = (date: string) => (date === today ? "today" : date === tomorrow ? "tomorrow" : format(parseISO(date), "EEE d MMM"));
  const list: { id: string; urgency: string; text: string }[] = [];
  for (const order of orders) {
    if (order.status === "DELIVERED") continue;
    const what = `${order.item}${nameOf(order) ? ` for ${nameOf(order)}` : ""}`;
    const add = (urgency: string, text: string) => list.push({ id: order.id, urgency, text });
    const session = running(order);
    if (session && now - session.start > LONG_SESSION) add("0", `Still working on ${what}? The timer has been on for ${duration(now - session.start)}`);
    if (!order.due) continue;
    if (order.due < today) add(order.due, `${what} was due ${day(order.due)}`);
    else if (order.due <= soon) add(order.due, `${order.status === "READY" ? "Deliver" : "Finish"} ${what}, due ${day(order.due)}`);
    else if (order.status === "BOOKED" && startBy(order) <= tomorrow) add(order.due, `Start ${what} ${startBy(order) <= today ? "today" : "tomorrow"}, due ${day(order.due)}`);
  }
  return list.sort((a, b) => a.urgency.localeCompare(b.urgency));
}

/** Finished orders count in the month they became ready; work and supplies in the month they happened. */
export function monthTotals(month: string, orders: Order[], supplies: Supply[], now: number) {
  const inMonth = (ms?: number) => !!ms && format(ms, "yyyy-MM") === month;
  const done = orders.filter(o => inMonth(o.log.READY ?? o.log.DELIVERED));
  const bought = supplies.filter(s => s.date.startsWith(month));
  const sales = round(done.reduce((n, o) => n + o.price, 0)), spent = round(bought.reduce((n, s) => n + s.cost, 0));
  const time = worked(orders.flatMap(o => o.sessions.filter(s => inMonth(s.start))), now);
  const counts = new Map<string, number>();
  done.forEach(o => counts.set(o.item, (counts.get(o.item) ?? 0) + 1));
  return {
    done, bought, sales, spent, time, profit: round(sales - spent),
    perHour: time >= 1800000 ? round((sales - spent) / (time / 3600000)) : null,
    best: Array.from(counts).sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
