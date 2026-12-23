import {
  addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, limitToLast, onSnapshot,
  orderBy, query, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Role = "HUSBAND" | "WIFE";
export type ReadTimes = Partial<Record<Role, number>>;

export interface ChatMessage {
  id: string;
  sender: Role;
  text: string;
  sentAt: number;
  lovedBy: Role[];
  replyTo?: { sender: Role; text: string };
  /** Still waiting to reach the server */
  sending: boolean;
}

export const MAX_LENGTH = 2000;
const QUOTE_LENGTH = 120;

// Messages sit beside the household document, which has a size limit
const messagesOf = (household: string) => collection(db, "households", household, "messages");
const readTimesOf = (household: string) => doc(db, "households", household, "chat", "readTimes");

export function watchMessages(
  household: string, count: number,
  onChange: (messages: ChatMessage[]) => void, onError: () => void,
) {
  return onSnapshot(
    query(messagesOf(household), orderBy("sentAt"), limitToLast(count)),
    { includeMetadataChanges: true },
    snapshot => onChange(snapshot.docs.map(message => {
      const data = message.data({ serverTimestamps: "estimate" });
      return {
        id: message.id,
        sender: data.sender,
        text: data.text,
        sentAt: data.sentAt?.toMillis?.() ?? Date.now(),
        lovedBy: data.lovedBy ?? [],
        replyTo: data.replyTo,
        sending: message.metadata.hasPendingWrites,
      };
    })),
    onError,
  );
}

export const watchReadTimes = (household: string, onChange: (times: ReadTimes) => void) =>
  onSnapshot(readTimesOf(household), snapshot => onChange(snapshot.data() ?? {}), () => {});

export const markReadUpTo = (household: string, role: Role, sentAt: number) =>
  setDoc(readTimesOf(household), { [role]: sentAt }, { merge: true });

export const postMessage = (household: string, sender: Role, text: string, replyTo?: ChatMessage) =>
  addDoc(messagesOf(household), {
    sender,
    text,
    sentAt: serverTimestamp(),
    lovedBy: [],
    ...(replyTo && { replyTo: { sender: replyTo.sender, text: replyTo.text.slice(0, QUOTE_LENGTH) } }),
  });

export const setLoved = (household: string, message: ChatMessage, role: Role, loved: boolean) =>
  updateDoc(doc(messagesOf(household), message.id), { lovedBy: loved ? arrayUnion(role) : arrayRemove(role) });

export const removeMessage = (household: string, id: string) => deleteDoc(doc(messagesOf(household), id));
