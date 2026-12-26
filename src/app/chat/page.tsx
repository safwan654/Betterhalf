"use client";

import { Fragment, RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { format, isToday, isYesterday } from "date-fns";
import { Check, CheckCheck, ChevronLeft, Clock, Copy, Heart, Reply, SendHorizontal, Trash2, X } from "lucide-react";
import { useGlobal } from "@/context/GlobalContext";
import { useChat } from "@/context/ChatContext";
import { ChatMessage, markReadUpTo, MAX_LENGTH, postMessage, removeMessage, setLoved } from "@/lib/chat";
import { cn } from "@/lib/utils";

const STARTERS = ["Good morning, love ☀️", "Thinking of you 💗", "How is your day going?"];
const NEAR_BOTTOM = 120;

const dayLabel = (time: number) =>
  isToday(time) ? "Today" : isYesterday(time) ? "Yesterday" : format(time, "EEEE, d MMMM yyyy");
// Only emojis, up to three: shown large like a sticker
const BIG_EMOJI = new RegExp("^(?:\\p{Extended_Pictographic}[\\p{Emoji_Modifier}\\u200d\\ufe0f\\p{Extended_Pictographic}]*\\s*){1,3}$", "u");
const isBigEmoji = (text: string) => text.length <= 24 && BIG_EMOJI.test(text);

/**
 * Pins the chat to the space above the phone's keyboard and stops the page
 * behind it from moving, so only the messages scroll. Styles are set directly
 * because re-rendering on every viewport event makes scrolling stutter.
 */
function useFixedScreen(screen: RefObject<HTMLDivElement>) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("chat-open");
    window.scrollTo(0, 0);

    const viewport = window.visualViewport;
    const fit = () => {
      if (!viewport || !screen.current) return;
      // iPhones push the page up when the keyboard opens
      if (window.scrollY) window.scrollTo(0, 0);
      const keyboardOpen = window.innerHeight - viewport.height > 80;
      const { style } = screen.current;
      style.height = keyboardOpen ? `${viewport.height}px` : "";
      style.top = keyboardOpen ? `${viewport.offsetTop}px` : "";
      screen.current.toggleAttribute("data-keyboard", keyboardOpen);
    };
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      root.classList.remove("chat-open");
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
    };
  }, [screen]);
}

export default function ChatPage() {
  const router = useRouter();
  const {
    activeUser, householdId: household, husbandName, wifeName, husbandPhoto, wifePhoto,
    husbandTimezone, wifeTimezone, messagePartner,
  } = useGlobal();
  const { messages, readTimes, status, hasEarlier, loadEarlier } = useChat();
  const screen = useRef<HTMLDivElement>(null);
  useFixedScreen(screen);

  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const atBottom = useRef(true);
  // The first message, and how far we were from the end, when earlier ones were asked for
  const place = useRef<{ firstId: string; fromEnd: number } | null>(null);

  const isHusband = activeUser === "HUSBAND";
  const partner = isHusband ? "WIFE" : "HUSBAND";
  const partnerName = isHusband ? wifeName : husbandName;
  const partnerPhoto = isHusband ? wifePhoto : husbandPhoto;
  const partnerReadAt = readTimes[partner] ?? 0;
  const myReadAt = readTimes[activeUser] ?? 0;
  const newestFromPartner = messages.filter(m => m.sender === partner).at(-1)?.sentAt ?? 0;

  const [partnerTime, setPartnerTime] = useState("");
  useEffect(() => {
    const update = () => {
      try {
        setPartnerTime(new Date().toLocaleTimeString("en-US", {
          timeZone: isHusband ? wifeTimezone : husbandTimezone, hour: "numeric", minute: "2-digit",
        }));
      } catch {
        setPartnerTime("");
      }
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [isHusband, husbandTimezone, wifeTimezone]);

  // Messages count as read only while the chat is really on screen
  useEffect(() => {
    const markRead = () => {
      if (household && document.visibilityState === "visible" && newestFromPartner > myReadAt) {
        markReadUpTo(household, activeUser, newestFromPartner).catch(() => {});
      }
    };
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [household, activeUser, newestFromPartner, myReadAt]);

  // Follow new messages, but stay put while someone is reading older ones
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (place.current) {
      if (messages[0]?.id === place.current.firstId) return;
      el.scrollTop = el.scrollHeight - place.current.fromEnd;
      place.current = null;
    } else if (atBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, replyTo, openId]);

  // Keep the newest message in view when the keyboard or message box changes size
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (atBottom.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Grow the box with the message
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const send = (text = draft) => {
    const message = text.trim();
    if (!message || !household) return;
    const quoted = replyTo ?? undefined;
    setDraft("");
    setReplyTo(null);
    setOpenId(null);
    setProblem("");
    atBottom.current = true;
    place.current = null;
    postMessage(household, activeUser, message, quoted)
      .then(() => messagePartner(message))
      .catch(() => {
        setProblem("That message wasn't sent. Please try again.");
        setDraft(current => current || message);
      });
  };

  const act = (action: Promise<unknown>, failed: string) => {
    setOpenId(null);
    setProblem("");
    action.catch(() => setProblem(failed));
  };

  return (
    <div
      ref={screen}
      className="chat-screen fixed inset-x-0 top-0 z-30 flex h-[100dvh] flex-col text-ink"
    >
      <header className="z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-2">
          <button onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full text-brand-600 active:bg-brand-50">
            <ChevronLeft className="h-6 w-6" />
          </button>
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold", isHusband ? "bg-blush text-berry" : "bg-mint text-leaf")}>
            {partnerPhoto ? <img src={partnerPhoto} alt="" className="h-full w-full object-cover" /> : partnerName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 pl-1">
            <h1 className="truncate text-base font-bold leading-tight">{partnerName}</h1>
            {partnerTime && <p className="text-xs text-muted-ink">{partnerTime} for {partnerName}</p>}
          </div>
        </div>
      </header>

      <div
        ref={list}
        onScroll={e => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
          if (atBottom.current) place.current = null;
        }}
        className="chat-scroll min-h-0 flex-1"
      >
        <div role="log" aria-label={`Chat with ${partnerName}`} className="mx-auto flex min-h-[calc(100%+1px)] max-w-md flex-col justify-end px-3 py-4">
          {status === "LOADING" && <p className="m-auto text-sm text-muted-ink">Loading messages…</p>}
          {status === "ERROR" && <p className="m-auto text-center text-sm text-muted-ink">Messages couldn&apos;t load. Close the app and open it again.</p>}
          {status === "READY" && messages.length === 0 && (
            <div className="m-auto flex flex-col items-center gap-4 text-center">
              <span aria-hidden className="heart-beat text-5xl">💗</span>
              <p className="text-base font-bold">Say something sweet to {partnerName}</p>
              <div className="flex flex-col gap-2">
                {STARTERS.map(starter => (
                  <button key={starter} onClick={() => send(starter)} className="rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-semibold active:bg-brand-50">{starter}</button>
                ))}
              </div>
            </div>
          )}
          {hasEarlier && (
            <button
              onClick={() => {
                const el = list.current;
                if (el) place.current = { firstId: messages[0].id, fromEnd: el.scrollHeight - el.scrollTop };
                loadEarlier();
              }}
              className="mx-auto mb-3 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-brand-600"
            >
              Show earlier messages
            </button>
          )}

          {messages.map((message, i) => {
            const mine = message.sender === activeUser;
            const previous = messages[i - 1];
            const newDay = !previous || dayLabel(previous.sentAt) !== dayLabel(message.sentAt);
            const grouped = !newDay && previous.sender === message.sender;
            const big = !message.replyTo && isBigEmoji(message.text);
            const loved = message.lovedBy.includes(activeUser);
            const read = partnerReadAt >= message.sentAt;
            const Tick = message.sending ? Clock : read ? CheckCheck : Check;
            return (
              <Fragment key={message.id}>
                {newDay && <p className="mx-auto my-3 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted-ink">{dayLabel(message.sentAt)}</p>}
                <div className={cn("flex flex-col", mine ? "items-end" : "items-start", grouped ? "mt-1" : "mt-3", message.lovedBy.length > 0 && "mb-3")}>
                  <button
                    onClick={() => setOpenId(openId === message.id ? null : message.id)}
                    aria-expanded={openId === message.id}
                    className={cn(
                      "chat-pop relative max-w-[80%] select-text rounded-3xl px-3.5 py-2 text-left text-[15px] leading-snug",
                      message.sender === "HUSBAND" ? "bg-mint" : "bg-blush",
                      mine ? "rounded-br-lg" : "rounded-bl-lg",
                      big && "bg-transparent px-1",
                    )}
                  >
                    {message.replyTo && (
                      <span className="mb-1.5 block rounded-xl bg-white/60 px-2.5 py-1.5 text-xs">
                        <span className="block font-bold">{message.replyTo.sender === activeUser ? "You" : partnerName}</span>
                        <span className="line-clamp-2 break-words">{message.replyTo.text}</span>
                      </span>
                    )}
                    <span className={cn("whitespace-pre-wrap break-words [overflow-wrap:anywhere]", big && "block text-5xl leading-tight")}>{message.text}</span>
                    <span className="float-right ml-2.5 mt-1.5 flex items-center gap-1 text-[11px] leading-none text-ink/75">
                      {format(message.sentAt, "h:mm a")}
                      {mine && <Tick role="img" aria-label={message.sending ? "Sending" : read ? "Read" : "Sent"} className={cn("h-3.5 w-3.5", read && !message.sending && "text-brand-600")} />}
                    </span>
                    {message.lovedBy.length > 0 && (
                      <span aria-label="Loved" className={cn("pop absolute -bottom-3 rounded-full border border-line bg-surface px-1.5 py-0.5 text-xs leading-none", mine ? "left-3" : "right-3")}>
                        💗{message.lovedBy.length > 1 && " 2"}
                      </span>
                    )}
                  </button>
                  {openId === message.id && (
                    <div className={cn("flex gap-1 rounded-full border border-line bg-surface p-1", message.lovedBy.length > 0 ? "mt-4" : "mt-1.5")}>
                      {[
                        { label: loved ? "Unlove" : "Love", icon: Heart, run: () => act(setLoved(household!, message, activeUser, !loved), "That heart wasn't saved.") },
                        { label: "Reply", icon: Reply, run: () => { setReplyTo(message); setOpenId(null); input.current?.focus(); } },
                        { label: "Copy", icon: Copy, run: () => act(navigator.clipboard.writeText(message.text), "That message couldn't be copied.") },
                        ...(mine ? [{ label: "Delete", icon: Trash2, run: () => {
                          if (window.confirm("Delete this message for both of you?")) act(removeMessage(household!, message.id), "That message wasn't deleted.");
                        } }] : []),
                      ].map(({ label, icon: Icon, run }) => (
                        <button key={label} onClick={run} className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-ink active:bg-brand-50">
                          <Icon className={cn("h-4 w-4 text-brand-600", label === "Unlove" && "fill-current")} />
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>

      <div className="chat-composer mx-auto w-full max-w-md px-3 pt-1">
        {problem && <p role="alert" className="mb-2 rounded-2xl bg-ink px-4 py-2.5 text-center text-xs font-semibold text-white">{problem}</p>}
        <div className="liquid-glass rounded-[26px] p-1.5">
          {replyTo && (
            <div className="mb-1.5 flex items-center gap-2 rounded-2xl bg-white/70 py-1 pl-3 text-xs">
              <p className="min-w-0 flex-1">
                <span className="block font-bold">Replying to {replyTo.sender === activeUser ? "yourself" : partnerName}</span>
                <span className="block truncate">{replyTo.text}</span>
              </p>
              <button onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="flex h-10 w-10 shrink-0 items-center justify-center"><X className="h-4 w-4" /></button>
            </div>
          )}
          <form onSubmit={e => { e.preventDefault(); send(); }} className="flex items-end gap-1.5">
            <textarea
              ref={input}
              rows={1}
              value={draft}
              maxLength={MAX_LENGTH}
              onChange={e => setDraft(e.target.value)}
              placeholder={`Message ${partnerName}`}
              aria-label={`Message ${partnerName}`}
              className="max-h-[120px] min-w-0 touch-pan-y overscroll-contain flex-1 resize-none bg-transparent px-3 py-2 text-base leading-6 placeholder:text-muted-ink focus:outline-none"
            />
            {/* Keeps the keyboard open after sending */}
            <button
              type={draft.trim() ? "submit" : "button"}
              onPointerDown={e => e.preventDefault()}
              onClick={draft.trim() ? undefined : () => send("💗")}
              aria-label={draft.trim() ? "Send" : "Send a heart"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-candy text-cocoa active:scale-90"
            >
              {draft.trim() ? <SendHorizontal className="h-5 w-5" /> : <Heart className="h-5 w-5 fill-current" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
