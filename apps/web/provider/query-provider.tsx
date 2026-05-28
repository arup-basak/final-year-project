"use client";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import React from "react";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry failed queries up to 2 times
      retry: 2,
      // Stale time of 5 minutes (data considered fresh for 5 min)
      staleTime: 1000 * 60 * 5,
      // Cache time of 10 minutes
      gcTime: 1000 * 60 * 10,
      // Refetch on window focus (handled via focusManager for native)
      refetchOnWindowFocus: true,
      // Refetch on reconnect
      refetchOnReconnect: true,
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
    },
  },
});

interface QueryProviderProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

export { queryClient };
