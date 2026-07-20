"use client";

import { useQuery } from "@tanstack/react-query";
import type { GraphNode, GraphEdge } from "@/lib/types";

export type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  isLive: boolean;
};

export function useGraphData() {
  return useQuery<GraphData>({
    queryKey: ["graph"],
    queryFn: async () => {
      const res = await fetch("/api/graph");
      if (!res.ok) throw new Error("graph fetch failed");
      const data = (await res.json()) as { nodes: GraphNode[]; edges: GraphEdge[] };
      return { ...data, isLive: true };
    },
    staleTime: 1000 * 60 * 5,
    refetchInterval: false,
  });
}
