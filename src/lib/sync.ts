import { deleteField } from "firebase/firestore";

type Item = { id: string | number };
export type ListChange<T> = (server: T[] | undefined) => T[];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// Firestore rejects undefined values, and they cannot be stored inside lists
const clean = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Describe an edit to a list so it can be replayed on the latest server copy.
 * Only the items and fields this device changed are touched, so an edit the
 * partner made at the same moment survives. Safe to apply more than once.
 */
export function listChange<T extends Item>(prev: T[], next: T[]): ListChange<T> | null {
  if (same(prev, next)) return null;
  const before = new Map(prev.map(item => [item.id, item]));
  const nextIds = next.map(item => item.id);
  const kept = new Set(nextIds);
  const removed = new Set(prev.filter(item => !kept.has(item.id)).map(item => item.id));
  const added = next.filter(item => !before.has(item.id));
  const edits = new Map<Item["id"], [string, unknown][]>();

  for (const item of next) {
    const old = before.get(item.id) as Record<string, unknown> | undefined;
    if (!old) continue;
    const current = item as Record<string, unknown>;
    const fields = Array.from(new Set([...Object.keys(old), ...Object.keys(current)])).filter(k => !same(old[k], current[k]));
    if (fields.length) edits.set(item.id, fields.map(k => [k, current[k]]));
  }

  return (server) => {
    const result = (server ?? prev)
      .filter(item => !removed.has(item.id))
      .map(item => {
        const changes = edits.get(item.id);
        return changes ? ({ ...item, ...Object.fromEntries(changes) } as T) : item;
      });
    const present = new Set(result.map(item => item.id));
    for (const item of added) {
      if (present.has(item.id)) continue;
      if (nextIds[0] === item.id) result.unshift(item);
      else result.push(item);
    }
    if (result.length === next.length && result.every(item => kept.has(item.id))) {
      result.sort((a, b) => nextIds.indexOf(a.id) - nextIds.indexOf(b.id));
    }
    return clean(result);
  };
}

/** The parts of a map that changed, ready for a merge write. Null when nothing did. */
export function mapChange(prev: object | undefined, next: object): Record<string, unknown> | null {
  const before = (prev ?? {}) as Record<string, unknown>;
  const after = next as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  for (const key of Array.from(new Set([...Object.keys(before), ...Object.keys(after)]))) {
    const a = before[key];
    const b = after[key];
    if (same(a, b)) continue;
    // A merge write never removes keys by itself, so deletions must be explicit
    if (b === undefined) patch[key] = deleteField();
    else if (isMap(a) && isMap(b)) patch[key] = mapChange(a, b);
    else patch[key] = clean(b);
  }
  return Object.keys(patch).length ? patch : null;
}
