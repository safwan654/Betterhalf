import { ChatProvider } from "@/context/ChatContext";
import BottomNavigation from "@/components/layout/bottom-navigation";
import "./globals.css";
import { Nunito } from "next/font/google";
import { GlobalProvider } from "@/context/GlobalContext";
import EntryAnimation from "@/components/animations/EntryAnimation";
import NotificationAlert from "@/components/animations/NotificationAlert";
import AuthGuard from "@/components/layout/auth-guard";

import type { Metadata, Viewport } from 'next';

const sans = Nunito({ subsets: ["latin"], variable: "--font-sans" });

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
  themeColor: "#FFF4EB",
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable}>
      <head>
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossOrigin="anonymous" />
      </head>
      <body className="font-sans">
        <GlobalProvider>
          <ChatProvider>
            <AuthGuard>
              {children}
              <BottomNavigation />
              <EntryAnimation />
              <NotificationAlert />
            </AuthGuard>
          </ChatProvider>
        </GlobalProvider>
      </body>
    </html>
  );
}
