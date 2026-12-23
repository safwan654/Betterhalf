"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Activity, BookHeart, Grip } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BottomNavigation() {
  const pathname = usePathname();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Journal", href: "/journal", icon: BookHeart },
    { label: "Spiritual", href: "/spiritual", icon: Sparkles },
    { label: "Health", href: "/health", icon: Activity },
    { label: "More", href: "/more", icon: Grip },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-surface pb-[max(env(safe-area-inset-bottom,10px),10px)]">
      <div className="mx-auto flex max-w-md items-center px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 pt-2 pb-1 text-[11px] transition-colors",
                isActive
                  ? "font-bold text-brand-600"
                  : "font-semibold text-muted-ink hover:text-ink"
              )}
            >
              <span className={cn("rounded-full px-4 py-1 transition-colors", isActive && "bg-brand-100")}>
                <Icon className={cn("h-5 w-5", isActive ? "stroke-[2.25]" : "stroke-[1.75]")} />
              </span>
              <span className="leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}