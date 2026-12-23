"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useGlobal } from "@/context/GlobalContext";
import { ChatMessage, ReadTimes, watchMessages, watchReadTimes } from "@/lib/chat";

const PAGE = 50;

interface ChatContextType {
  messages: ChatMessage[];
  readTimes: ReadTimes;
  status: "LOADING" | "READY" | "ERROR";
  unread: number;
  hasEarlier: boolean;
  loadEarlier: () => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

/** Listens in the background so the unread badge works on every page. */
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { householdPin: household, activeUser } = useGlobal();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [readTimes, setReadTimes] = useState<ReadTimes | null>(null);
  const [status, setStatus] = useState<ChatContextType["status"]>("LOADING");
  const [count, setCount] = useState(PAGE);

  useEffect(() => {
    setMessages([]);
    setReadTimes(null);
    setStatus("LOADING");
    setCount(PAGE);
    if (household) return watchReadTimes(household, setReadTimes);
  }, [household]);

  useEffect(() => {
    if (!household) return;
    return watchMessages(
      household, count,
      latest => { setMessages(latest); setStatus("READY"); },
      () => setStatus("ERROR"),
    );
  }, [household, count]);

  const value = useMemo(() => ({
    messages,
    readTimes: readTimes ?? {},
    status,
    // Wait for the read times, or everything would flash up as unread
    unread: readTimes
      ? messages.filter(m => m.sender !== activeUser && m.sentAt > (readTimes[activeUser] ?? 0)).length
      : 0,
    hasEarlier: messages.length >= count,
    loadEarlier: () => setCount(current => current + PAGE),
  }), [messages, readTimes, status, activeUser, count]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error("useChat must be used inside ChatProvider");
  return chat;
}
