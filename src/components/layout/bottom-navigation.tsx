"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Activity, BookHeart, Grip, MessageCircleHeart } from "lucide-react";
import { useChat } from "@/context/ChatContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Journal", href: "/journal", icon: BookHeart },
  { label: "Chat", href: "/chat", icon: MessageCircleHeart },
  { label: "Spiritual", href: "/spiritual", icon: Sparkles },
  { label: "Health", href: "/health", icon: Activity },
  { label: "More", href: "/more", icon: Grip },
];

const HIDDEN_ON = ["/login", "/settings", "/chat"];
// Pages opened from More that have no tab of their own
const UNDER_MORE = ["/more", "/finance", "/tasks"];

/** Floating glass bar. It lives in the layout so the bubble can slide between tabs. */
export default function BottomNavigation() {
  const pathname = usePathname();
  const { unread } = useChat();
  if (HIDDEN_ON.includes(pathname)) return null;

  const current = UNDER_MORE.some(path => pathname.startsWith(path)) ? "/more" : pathname;
  const activeIndex = NAV_ITEMS.findIndex(item => item.href === current);

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(calc(env(safe-area-inset-bottom)-10px),12px)]"
    >
      <div className="liquid-glass pointer-events-auto relative mx-auto flex max-w-md rounded-full p-1">
        {activeIndex >= 0 && (
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 transition-transform duration-500 ease-[cubic-bezier(0.3,1.35,0.5,1)]"
            style={{ width: `calc((100% - 0.5rem) / ${NAV_ITEMS.length})`, transform: `translateX(${activeIndex * 100}%)` }}
          >
            <span key={activeIndex} className="glass-bubble block h-full w-full rounded-full" />
          </span>
        )}
        {NAV_ITEMS.map((item, index) => {
          const Icon = item.icon;
          const isActive = index === activeIndex;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[11px] transition-[color,transform] duration-200 active:scale-90",
                isActive ? "font-bold text-brand-700" : "font-semibold text-ink"
              )}
            >
              <span className="relative">
                <Icon className={cn("h-[22px] w-[22px]", isActive ? "stroke-[2.25]" : "stroke-[1.75]")} />
                {item.href === "/chat" && unread > 0 && (
                  <span className="pop absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-none text-white">
                    {unread > 9 ? "9+" : unread}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </span>
              <span className="leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
