"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Splash from "@/components/layout/splash";
import { useGlobal } from "@/context/GlobalContext";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useGlobal();
  const router = useRouter();
  const pathname = usePathname();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Basic protection logic
    if (!isAuthenticated && pathname !== "/login") {
      router.replace("/login");
    } else {
      setIsReady(true);
    }
  }, [isAuthenticated, pathname, router]);

  if (!isReady || (!isAuthenticated && pathname !== "/login")) {
    return <Splash />;
  }

  return <>{children}</>;
}
