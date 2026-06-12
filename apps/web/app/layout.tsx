import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@repo/ui/styles";
import { Sidebar } from "@/components/sidebar";
import { QueryProvider } from "../provider/query-provider";
import { TickerDrawerProvider } from "@/contexts/ticker-drawer";
import { TickerDrawer } from "@/components/ticker-drawer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MarketMind India — Dashboard",
  description: "Causal Inference Engine for the Indian Stock Market",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <QueryProvider>
          <TickerDrawerProvider>
            <div className="flex h-screen overflow-hidden">
              <Sidebar />
              <main className="flex-1 min-h-0 overflow-hidden">{children}</main>
            </div>
            <TickerDrawer />
          </TickerDrawerProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
