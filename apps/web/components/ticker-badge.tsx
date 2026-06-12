"use client";

import { useTickerDrawer } from "@/contexts/ticker-drawer";
import type { ReactNode } from "react";

type Props = {
  symbol: string;
  children: ReactNode;
  className?: string;
};

export function TickerBadge({ symbol, children, className }: Props) {
  const { openTicker } = useTickerDrawer();

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openTicker(symbol);
      }}
      className={className}
    >
      {children}
    </button>
  );
}
