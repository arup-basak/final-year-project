"use client";

import { useEffect, useRef } from "react";
import type { GraphNode, GraphEdge } from "@/lib/mock-data";

export const NODE_COLORS: Record<string, { background: string; border: string; font: string }> = {
  commodity: { background: "#78350f", border: "#f59e0b", font: "#fbbf24" },
  macro:     { background: "#1e3a5f", border: "#3b82f6", font: "#60a5fa" },
  company:   { background: "#052e16", border: "#22c55e", font: "#4ade80" },
  person:    { background: "#3b0764", border: "#a855f7", font: "#c084fc" },
  sector:    { background: "#0c1a2e", border: "#06b6d4", font: "#22d3ee" },
};

export const EDGE_COLORS: Record<string, string> = {
  positive: "#22c55e",
  negative: "#ef4444",
  neutral:  "#6b7280",
};

function buildVisNode(n: GraphNode) {
  const c = NODE_COLORS[n.type] ?? NODE_COLORS.company!;
  return {
    id: n.id,
    label: n.label,
    color: {
      background: c.background,
      border: c.border,
      highlight: { background: c.background, border: c.border },
      hover:      { background: c.background, border: c.border },
    },
    font: { color: c.font, face: "monospace", size: 11 },
    borderWidth: 1.5,
    borderWidthSelected: 2.5,
    size: 18,
    opacity: 1.0,
  };
}

function buildVisEdge(e: GraphEdge) {
  const col = EDGE_COLORS[e.direction] ?? EDGE_COLORS.neutral;
  return {
    id:    `${e.from}::${e.to}::${e.label}`,
    from:  e.from,
    to:    e.to,
    label: e.weight.toFixed(1),
    title: e.label,
    color: { color: col, opacity: 0.55 },
    width: 1 + e.weight * 2,
    arrows: { to: { enabled: true, scaleFactor: 0.55 } },
    font:  { color: col, size: 8, align: "middle", strokeWidth: 0 },
    smooth: { enabled: true, type: "curvedCW" as const, roundness: 0.12 },
  };
}

interface Props {
  filteredNodes: GraphNode[];
  filteredEdges: GraphEdge[];
  selectedNodeId: string | null;
  neighborIds: Set<string>;
  physicsEnabled: boolean;
  onNodeClick: (nodeId: string | null) => void;
  onStabilized: () => void;
  height?: number;
}

export function EntityRelationshipGraph({
  filteredNodes,
  filteredEdges,
  selectedNodeId,
  neighborIds,
  physicsEnabled,
  onNodeClick,
  onStabilized,
  height,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const networkRef  = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const visNodesRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const visEdgesRef = useRef<any>(null);

  // Stable callback refs — event handlers read from these so they never go stale
  const onNodeClickRef  = useRef(onNodeClick);
  const onStabilizedRef = useRef(onStabilized);
  useEffect(() => { onNodeClickRef.current = onNodeClick; });
  useEffect(() => { onStabilizedRef.current = onStabilized; });

  // Latest data refs — init() reads these after its async gap
  const pendingNodesRef = useRef(filteredNodes);
  const pendingEdgesRef = useRef(filteredEdges);
  useEffect(() => { pendingNodesRef.current = filteredNodes; });
  useEffect(() => { pendingEdgesRef.current = filteredEdges; });

  // Effect 1: One-time network construction
  useEffect(() => {
    if (!containerRef.current) return;
    let destroyed = false;

    async function init() {
      const { Network, DataSet } = await import("vis-network/standalone");
      if (destroyed || !containerRef.current) return;

      const vn = new DataSet(pendingNodesRef.current.map(buildVisNode) as never[]);
      const ve = new DataSet(pendingEdgesRef.current.map(buildVisEdge) as never[]);
      visNodesRef.current = vn;
      visEdgesRef.current = ve;

      const network = new Network(
        containerRef.current,
        { nodes: vn, edges: ve },
        {
          physics: {
            enabled: true,
            stabilization: { iterations: 200, updateInterval: 25 },
            barnesHut: {
              gravitationalConstant: -9000,
              centralGravity: 0.25,
              springLength: 140,
              springConstant: 0.035,
              damping: 0.12,
            },
          },
          nodes:       { shape: "dot" },
          edges:       { smooth: { enabled: true, type: "curvedCW", roundness: 0.12 } },
          interaction: { hover: true, tooltipDelay: 150, zoomView: true, dragView: true },
          layout:      { improvedLayout: true },
        }
      );
      networkRef.current = network;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      network.on("click", (params: any) => {
        onNodeClickRef.current(params.nodes.length > 0 ? (params.nodes[0] as string) : null);
      });

      network.on("stabilized", () => {
        onStabilizedRef.current();
      });
    }

    init();

    return () => {
      destroyed = true;
      networkRef.current?.destroy();
      networkRef.current  = null;
      visNodesRef.current = null;
      visEdgesRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect 2: Sync DataSets when filtered data changes
  useEffect(() => {
    const vn = visNodesRef.current;
    const ve = visEdgesRef.current;
    if (!vn || !ve) return;

    const newIds      = new Set(filteredNodes.map((n) => n.id));
    const existingIds = new Set<string>(vn.getIds() as string[]);

    const toRemove = [...existingIds].filter((id) => !newIds.has(id));
    if (toRemove.length) vn.remove(toRemove);

    const toAdd = filteredNodes.filter((n) => !existingIds.has(n.id));
    if (toAdd.length) vn.add(toAdd.map(buildVisNode) as never[]);

    const toUpdate = filteredNodes.filter((n) => existingIds.has(n.id));
    if (toUpdate.length) vn.update(toUpdate.map((n) => ({ id: n.id, label: n.label })));

    ve.clear();
    if (filteredEdges.length) ve.add(filteredEdges.map(buildVisEdge) as never[]);
  }, [filteredNodes, filteredEdges]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect 3: Highlight selected node + neighbours, fade the rest
  useEffect(() => {
    const vn = visNodesRef.current;
    if (!vn) return;

    if (selectedNodeId === null) {
      vn.update(filteredNodes.map((n) => ({ id: n.id, opacity: 1.0, borderWidth: 1.5 })));
    } else {
      vn.update(
        filteredNodes.map((n) => ({
          id: n.id,
          opacity: neighborIds.has(n.id) ? 1.0 : 0.12,
          borderWidth: n.id === selectedNodeId ? 3.5 : 1.5,
        }))
      );
    }
  }, [selectedNodeId, neighborIds, filteredNodes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect 4: Physics toggle
  useEffect(() => {
    const net = networkRef.current;
    if (!net) return;
    net.setOptions({ physics: { enabled: physicsEnabled } });
    if (physicsEnabled) net.startSimulation();
  }, [physicsEnabled]);

  return (
    <div
      ref={containerRef}
      className={`w-full [&_canvas]:!bg-transparent ${height === undefined ? "h-full" : ""}`}
      style={height !== undefined ? { height } : undefined}
    />
  );
}
