import "./globals.css";
import { Albert_Sans } from "next/font/google";
import { GlobalProvider } from "@/context/GlobalContext";
import EntryAnimation from "@/components/animations/EntryAnimation";
import NotificationAlert from "@/components/animations/NotificationAlert";
import AuthGuard from "@/components/layout/auth-guard";

import type { Metadata, Viewport } from 'next';

const sans = Albert_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "BetterHalf OS",
  description: "Shared Command Center for Couples",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BetterHalf",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="font-sans">
        <GlobalProvider>
          <AuthGuard>
            {children}
            <EntryAnimation />
            <NotificationAlert />
          </AuthGuard>
        </GlobalProvider>
      </body>
    </html>
  );
}
