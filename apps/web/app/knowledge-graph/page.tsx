"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { EntityRelationshipGraph, EDGE_COLORS } from "@/components/entity-relationship-graph";
import { GraphControls, ALL_NODE_TYPES } from "@/components/graph-controls";
import type { NodeType, EdgeKind } from "@/components/graph-controls";
import { GraphNodePanel } from "@/components/graph-node-panel";
import { useGraphData } from "@/hooks/use-graph-data";
import type { GraphNode } from "@/lib/mock-data";

const NODE_STYLE: Record<string, { fill: string; stroke: string; text: string }> = {
  commodity: { fill: "#78350f", stroke: "#f59e0b", text: "#fbbf24" },
  macro:     { fill: "#1e3a5f", stroke: "#3b82f6", text: "#60a5fa" },
  company:   { fill: "#052e16", stroke: "#22c55e", text: "#4ade80" },
  person:    { fill: "#3b0764", stroke: "#a855f7", text: "#c084fc" },
  sector:    { fill: "#0c1a2e", stroke: "#06b6d4", text: "#22d3ee" },
};

export default function KnowledgeGraphPage() {
  const { data, isLoading, isFetching, refetch } = useGraphData();

  const nodes  = data?.nodes  ?? [];
  const edges  = data?.edges  ?? [];
  const isLive = data?.isLive ?? false;

  // ── Filter state ──────────────────────────────────────────────────────────
  const [activeTypes, setActiveTypes] = useState<Set<NodeType>>(new Set(ALL_NODE_TYPES));
  const [activeKinds, setActiveKinds] = useState<Set<EdgeKind>>(new Set(["factual", "causal"]));
  const [physicsEnabled, setPhysicsEnabled] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // ── Fullscreen ────────────────────────────────────────────────────────────
  const graphCardRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === graphCardRef.current);
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      graphCardRef.current?.requestFullscreen();
    }
  }

  function handleToggleType(t: NodeType) {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t); else next.add(t);
      return next;
    });
    setPhysicsEnabled(true); // re-settle after topology change
  }

  function handleToggleKind(k: EdgeKind) {
    setActiveKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
    setPhysicsEnabled(true);
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const filteredNodes = useMemo(
    () => nodes.filter((n) => activeTypes.has(n.type as NodeType)),
    [nodes, activeTypes]
  );

  const filteredNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const filteredEdges = useMemo(
    () =>
      edges.filter(
        (e) =>
          activeKinds.has(e.kind as EdgeKind) &&
          filteredNodeIds.has(e.from) &&
          filteredNodeIds.has(e.to)
      ),
    [edges, activeKinds, filteredNodeIds]
  );

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [nodes, selectedNodeId]
  );

  const neighborIds = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    const ids = new Set<string>();
    ids.add(selectedNodeId);
    for (const e of filteredEdges) {
      if (e.from === selectedNodeId) ids.add(e.to);
      if (e.to === selectedNodeId)   ids.add(e.from);
    }
    return ids;
  }, [selectedNodeId, filteredEdges]);

  const connectedEdges = useMemo(
    () =>
      filteredEdges.filter(
        (e) => e.from === selectedNodeId || e.to === selectedNodeId
      ),
    [filteredEdges, selectedNodeId]
  );

  const nodeCountByType = useMemo(
    () =>
      Object.fromEntries(
        ALL_NODE_TYPES.map((t) => [t, nodes.filter((n) => n.type === t).length])
      ),
    [nodes]
  );

  return (
    <div className="h-full overflow-y-auto">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg text-foreground">Knowledge Graph</h1>
            <p className="text-xs text-muted-foreground">
              Indian Economy directed graph G(V, E) · Weighted causal relationships
            </p>
          </div>
          <span
            className={`text-xs px-2 py-1 rounded border font-mono ${
              isLoading
                ? "border-border text-muted-foreground"
                : isLive
                ? "border-green-800 bg-green-950/50 text-green-400"
                : "border-yellow-800 bg-yellow-950/50 text-yellow-500"
            }`}
          >
            {isLoading ? "loading…" : isLive ? "live · db" : "mock · seed DB to load real data"}
          </span>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Graph card */}
        <div
          ref={graphCardRef}
          className={`rounded-xl border border-border p-5 space-y-4 ${
            isFullscreen ? "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background" : "bg-card/40"
          }`}
        >
          {/* Controls */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-semibold text-foreground text-sm">Entity Relationship Graph</h2>
            <div className="flex items-center gap-3 flex-wrap">
              <GraphControls
                activeTypes={activeTypes}
                onToggleType={handleToggleType}
                activeKinds={activeKinds}
                onToggleKind={handleToggleKind}
                physicsEnabled={physicsEnabled}
                onTogglePhysics={() => setPhysicsEnabled((p) => !p)}
                isFetching={isFetching}
                onRefresh={() => refetch()}
                nodeCountByType={nodeCountByType}
              />
              <button
                onClick={toggleFullscreen}
                title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="flex items-center gap-1 text-xs px-2.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* Graph canvas + optional node panel */}
          <div
            className={`rounded-lg border border-border bg-background/50 overflow-hidden ${
              isFullscreen ? "flex-1 min-h-0" : ""
            }`}
          >
            {isLoading ? (
              <div className={`flex items-center justify-center ${isFullscreen ? "h-full" : "h-110"}`}>
                <div className="text-xs text-muted-foreground animate-pulse">Loading graph…</div>
              </div>
            ) : (
              <div className={`flex gap-0 ${isFullscreen ? "h-full" : ""}`}>
                <div className={`${selectedNode ? "flex-1 min-w-0" : "w-full"} ${isFullscreen ? "h-full" : ""}`}>
                  <EntityRelationshipGraph
                    filteredNodes={filteredNodes}
                    filteredEdges={filteredEdges}
                    selectedNodeId={selectedNodeId}
                    neighborIds={neighborIds}
                    physicsEnabled={physicsEnabled}
                    onNodeClick={setSelectedNodeId}
                    onStabilized={() => setPhysicsEnabled(false)}
                    height={isFullscreen ? undefined : 440}
                  />
                </div>
                {selectedNode && (
                  <GraphNodePanel
                    node={selectedNode}
                    allNodes={nodes}
                    connectedEdges={connectedEdges}
                    onClose={() => setSelectedNodeId(null)}
                    onNavigateTo={(id) => setSelectedNodeId(id)}
                  />
                )}
              </div>
            )}
          </div>

          {/* Edge legend */}
          <div className="flex flex-wrap gap-4">
            {Object.entries(EDGE_COLORS).map(([dir, color]) => (
              <div key={dir} className="flex items-center gap-1.5 text-xs text-muted-foreground capitalize">
                <div className="w-8 h-px" style={{ background: color, opacity: 0.7 }} />
                {dir} impact
              </div>
            ))}
            <span className="text-xs text-muted-foreground ml-2">· Line weight = relationship strength</span>
          </div>
        </div>

        {/* Entity + edge tables */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Visible nodes */}
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground">Entities (Vertices)</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filteredNodes.length} of {nodes.length} nodes visible
              </p>
            </div>
            <div className="overflow-y-auto max-h-80 divide-y divide-border">
              {filteredNodes.map((node: GraphNode) => {
                const c = NODE_STYLE[node.type] ?? NODE_STYLE.company!;
                const isSelected = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                    className={`w-full px-5 py-3 flex items-center gap-3 hover:bg-muted/10 transition-colors text-left ${
                      isSelected ? "bg-muted/20" : ""
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: c.stroke }}
                    />
                    <span className="font-medium text-sm text-foreground">{node.label}</span>
                    <span
                      className="text-xs px-1.5 py-0.5 rounded border ml-auto capitalize"
                      style={{ borderColor: `${c.stroke}50`, background: `${c.fill}80`, color: c.text }}
                    >
                      {node.type}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visible edges */}
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground">Relationships (Edges)</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filteredEdges.length} of {edges.length} edges visible
              </p>
            </div>
            <div className="overflow-y-auto max-h-80 divide-y divide-border">
              {filteredEdges.map((edge, i) => {
                const from = nodes.find((n) => n.id === edge.from);
                const to   = nodes.find((n) => n.id === edge.to);
                const color = EDGE_COLORS[edge.direction];
                return (
                  <div key={i} className="px-5 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-foreground">{from?.label ?? edge.from.slice(0, 8)}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-medium text-foreground">{to?.label ?? edge.to.slice(0, 8)}</span>
                      <span className="ml-auto font-mono text-xs" style={{ color }}>
                        {edge.weight.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{edge.label}</span>
                      <span
                        className={`ml-auto text-xs px-1.5 py-0.5 rounded border ${
                          edge.kind === "causal"
                            ? "border-amber-800/40 bg-amber-950/40 text-amber-500"
                            : "border-border/40 text-muted-foreground"
                        }`}
                      >
                        {edge.kind}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded border capitalize" style={{ borderColor: `${color}40`, color }}>
                        {edge.direction}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Vertices",          value: nodes.length },
            { label: "Total Edges",              value: edges.length },
            { label: "Positive Relationships",   value: edges.filter((e) => e.direction === "positive").length },
            { label: "Negative Relationships",   value: edges.filter((e) => e.direction === "negative").length },
          ].map((s) => (
            <div key={s.label} className="p-4 rounded-xl border border-border bg-card/40 text-center">
              <div className="text-2xl font-bold font-mono text-foreground">
                {isLoading ? "—" : s.value}
              </div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
