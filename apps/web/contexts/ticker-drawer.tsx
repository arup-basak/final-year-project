"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type TickerDrawerCtx = {
  activeTicker: string | null;
  openTicker: (symbol: string) => void;
  closeTicker: () => void;
};

const TickerDrawerContext = createContext<TickerDrawerCtx | null>(null);

export function TickerDrawerProvider({ children }: { children: ReactNode }) {
  const [activeTicker, setActiveTicker] = useState<string | null>(null);

  return (
    <TickerDrawerContext.Provider
      value={{
        activeTicker,
        openTicker: (symbol) => setActiveTicker(symbol),
        closeTicker: () => setActiveTicker(null),
      }}
    >
      {children}
    </TickerDrawerContext.Provider>
  );
}

export function useTickerDrawer(): TickerDrawerCtx {
  const ctx = useContext(TickerDrawerContext);
  if (!ctx) throw new Error("useTickerDrawer must be used inside TickerDrawerProvider");
  return ctx;
}
