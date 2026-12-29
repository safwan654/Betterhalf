import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, signOut, Auth,
} from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, getDocs, runTransaction, setDoc, Timestamp, writeBatch, WriteBatch, QueryDocumentSnapshot } from "firebase/firestore";
import { app, db } from "@/lib/firebase";

export type Role = "HUSBAND" | "WIFE";
export interface Membership { householdId: string; role: Role; }

const INVITE_DAYS = 7;
const INVITE_LENGTH = 12;
// No 0/O, 1/I/L, so codes are easy to read aloud
const INVITE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

let instance: Auth | undefined;
/** Unlike getAuth, this leaves out Google's pop-up sign-in, which held up every start on phones. */
export const auth = (): Auth =>
  (instance ??= initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }));

const MEMBERSHIP = "bh_membership_";
export function saveMembership(uid: string, { householdId, role }: Membership) {
  forgetSessions();
  localStorage.setItem(MEMBERSHIP + uid, JSON.stringify({ householdId, role }));
}
export function savedMembership(uid: string): Membership | null {
  try { return JSON.parse(localStorage.getItem(MEMBERSHIP + uid) || "null"); } catch { return null; }
}
/** Who used this phone last, so the app can open before the account check finishes. */
export function lastSession(): (Membership & { uid: string }) | null {
  const keys = Object.keys(localStorage).filter(key => key.startsWith(MEMBERSHIP));
  if (keys.length !== 1) return null;
  const uid = keys[0].slice(MEMBERSHIP.length), membership = savedMembership(uid);
  return membership?.householdId ? { uid, ...membership } : null;
}
export function forgetSessions() {
  Object.keys(localStorage).filter(key => key.startsWith(MEMBERSHIP)).forEach(key => localStorage.removeItem(key));
}

export const signUp = (email: string, password: string) => createUserWithEmailAndPassword(auth(), email.trim(), password);
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth(), email.trim(), password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth(), email.trim());
export const endSession = () => signOut(auth());

/** Headers proving to our own API who is asking. */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = await auth().currentUser?.getIdToken();
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function loadMembership(uid: string): Promise<Membership | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? (snap.data() as Membership) : null;
}

const newHousehold = (uid: string) => ({
  ownerUid: uid,
  relationshipMode: "TOGETHER",
  husbandName: "Husband",
  wifeName: "Wife",
  currency: "$",
  tasks: [],
  liquidBalances: { husband: 0, wife: 0 },
});

export async function startHousehold(uid: string, role: Role): Promise<Membership> {
  const ref = doc(collection(db, "households"));
  const batch = writeBatch(db);
  batch.set(ref, newHousehold(uid));
  batch.set(doc(db, "users", uid), { householdId: ref.id, role });
  await batch.commit();
  return { householdId: ref.id, role };
}

async function inBatches(docs: QueryDocumentSnapshot[], add: (batch: WriteBatch, item: QueryDocumentSnapshot) => void) {
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach(item => add(batch, item));
    await batch.commit();
  }
}

/** Move an old PIN household to a private one. All or nothing: a failure leaves the old data in place. */
export async function moveHousehold(uid: string, role: Role, pin: string): Promise<Membership> {
  const oldRef = doc(db, "households", pin);
  const ref = doc(collection(db, "households"));
  // Chat messages are separate documents: copy them first, delete the originals last
  const chat = (await Promise.all(["messages", "chat"].map(name => getDocs(collection(oldRef, name))))).flatMap(part => part.docs);
  await inBatches(chat, (batch, old) => batch.set(doc(ref, old.ref.parent.id, old.id), old.data()));
  await runTransaction(db, async (tx) => {
    const old = await tx.get(oldRef);
    if (!old.exists()) throw new Error("No household uses that PIN.");
    if (old.data().moved) throw new Error("This household has already moved. Ask your partner for an invite code.");
    tx.set(ref, { ...old.data(), ownerUid: uid, movedFromPin: pin });
    tx.set(doc(db, "users", uid), { householdId: ref.id, role });
    // Leave a marker instead of the data, so the partner is told what to do
    tx.set(oldRef, { moved: true });
  });
  await inBatches(chat, (batch, old) => batch.delete(old.ref)).catch(() => {});
  return { householdId: ref.id, role };
}

export async function createInvite(householdId: string, role: Role): Promise<string> {
  // Rejection sampling keeps every character equally likely
  const limit = 256 - (256 % INVITE_ALPHABET.length);
  let code = "";
  while (code.length < INVITE_LENGTH) {
    for (const byte of Array.from(crypto.getRandomValues(new Uint8Array(INVITE_LENGTH)))) {
      if (byte < limit && code.length < INVITE_LENGTH) code += INVITE_ALPHABET[byte % INVITE_ALPHABET.length];
    }
  }
  await setDoc(doc(db, "invites", code), {
    householdId, role, expiresAt: Timestamp.fromMillis(Date.now() + INVITE_DAYS * 86400000),
  });
  return code;
}

/** Finds the code even when the whole invite message was pasted. */
export function readInviteCode(input: string): string {
  const text = input.toUpperCase();
  const group = `[${INVITE_ALPHABET}]{4}`;
  const found = text.match(new RegExp(`\\b${group}[^A-Z0-9]?${group}[^A-Z0-9]?${group}\\b`, "g"));
  return (found?.at(-1) ?? text).replace(/[^A-Z0-9]/g, "");
}

export async function joinHousehold(uid: string, input: string): Promise<Membership & { movedFromPin?: string }> {
  const code = readInviteCode(input);
  if (code.length !== INVITE_LENGTH) throw new Error("That invite code isn't complete. It has 12 letters and numbers, like ABCD-EFGH-JKMN.");
  const invite = (await getDoc(doc(db, "invites", code))).data();
  if (!invite || invite.expiresAt.toMillis() < Date.now()) {
    throw new Error("That invite code is wrong or has expired. Ask your partner for a new one.");
  }
  const membership = { householdId: invite.householdId as string, role: invite.role as Role };
  await setDoc(doc(db, "users", uid), { ...membership, inviteCode: code });
  await deleteDoc(doc(db, "invites", code)).catch(() => {});
  const household = (await getDoc(doc(db, "households", membership.householdId))).data();
  return { ...membership, movedFromPin: household?.movedFromPin };
}

export function accountError(error: unknown): string {
  const { code, message } = error as { code?: string; message?: string };
  switch (code) {
    case "auth/email-already-in-use": return "That email already has an account. Sign in instead.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password": return "That email or password isn't right.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/weak-password": return "Use a password with at least 6 characters.";
    case "auth/too-many-requests": return "Too many tries. Wait a few minutes and try again.";
    case "auth/configuration-not-found":
    case "auth/operation-not-allowed": return "Accounts aren't switched on for this app yet.";
    case "auth/network-request-failed":
    case "unavailable": return "No connection. Check your internet and try again.";
    case "permission-denied": return "You don't have access to that household.";
  }
  return code || !message ? "Something went wrong. Please try again." : message;
}
