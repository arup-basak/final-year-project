"use client";

import { X, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { NODE_COLORS, EDGE_COLORS } from "./entity-relationship-graph";
import type { GraphNode, GraphEdge } from "@/lib/mock-data";

interface Props {
  node: GraphNode;
  allNodes: GraphNode[];
  connectedEdges: GraphEdge[];
  onClose: () => void;
  onNavigateTo: (nodeId: string) => void;
}

function DirectionIcon({ direction }: { direction: GraphEdge["direction"] }) {
  const col = EDGE_COLORS[direction] ?? EDGE_COLORS.neutral;
  if (direction === "positive") return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" style={{ color: col }} />;
  if (direction === "negative") return <ArrowDownRight className="w-3.5 h-3.5 shrink-0" style={{ color: col }} />;
  return <Minus className="w-3.5 h-3.5 shrink-0" style={{ color: col }} />;
}

function WeightBar({ weight, direction }: { weight: number; direction: GraphEdge["direction"] }) {
  const col = EDGE_COLORS[direction] ?? EDGE_COLORS.neutral;
  return (
    <div className="h-1 w-12 rounded-full bg-muted overflow-hidden shrink-0">
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.round(weight * 100)}%`, background: col }}
      />
    </div>
  );
}

function ConnectionRow({
  edge,
  peerNode,
  onNavigateTo,
}: {
  edge: GraphEdge;
  peerNode: GraphNode | undefined;
  onNavigateTo: (id: string) => void;
}) {
  const c = NODE_COLORS[peerNode?.type ?? "company"] ?? NODE_COLORS.company!;
  return (
    <div className="px-4 py-2.5 flex flex-col gap-1 hover:bg-muted/20 transition-colors">
      <div className="flex items-center gap-2">
        <DirectionIcon direction={edge.direction} />
        <button
          onClick={() => peerNode && onNavigateTo(peerNode.id)}
          className="text-xs font-medium text-foreground hover:underline truncate text-left"
        >
          {peerNode?.label ?? "Unknown"}
        </button>
        <WeightBar weight={edge.weight} direction={edge.direction} />
        <span className="font-mono text-xs ml-auto shrink-0" style={{ color: EDGE_COLORS[edge.direction] }}>
          {edge.weight.toFixed(2)}
        </span>
      </div>
      <div className="flex items-center gap-1.5 pl-5">
        <span className="text-xs text-muted-foreground truncate">{edge.label}</span>
        <span
          className={`ml-auto shrink-0 text-xs px-1.5 py-px rounded border ${
            edge.kind === "causal"
              ? "border-amber-800/40 bg-amber-950/40 text-amber-500"
              : "border-border/40 bg-muted/40 text-muted-foreground"
          }`}
        >
          {edge.kind}
        </span>
      </div>
    </div>
  );
}

export function GraphNodePanel({ node, allNodes, connectedEdges, onClose, onNavigateTo }: Props) {
  const c = NODE_COLORS[node.type] ?? NODE_COLORS.company!;

  const outgoing = connectedEdges.filter((e) => e.from === node.id);
  const incoming = connectedEdges.filter((e) => e.to   === node.id);

  function findNode(id: string) {
    return allNodes.find((n) => n.id === id);
  }

  return (
    <div className="w-72 shrink-0 rounded-xl border border-border bg-card/40 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ background: c.border }}
            />
            <span className="font-semibold text-sm text-foreground truncate">{node.label}</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="text-xs px-1.5 py-px rounded border capitalize"
              style={{ borderColor: `${c.border}50`, background: `${c.background}80`, color: c.font }}
            >
              {node.type}
            </span>
            <span className="text-xs text-muted-foreground">
              {outgoing.length} out · {incoming.length} in
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0 mt-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Connections */}
      <div className="flex-1 overflow-y-auto">
        {outgoing.length === 0 && incoming.length === 0 ? (
          <p className="px-4 py-4 text-xs text-muted-foreground">
            No visible connections — adjust filters.
          </p>
        ) : (
          <>
            {outgoing.length > 0 && (
              <>
                <div className="px-4 pt-3 pb-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Outgoing ({outgoing.length})
                  </span>
                </div>
                <div className="divide-y divide-border/50">
                  {outgoing.map((e, i) => (
                    <ConnectionRow
                      key={i}
                      edge={e}
                      peerNode={findNode(e.to)}
                      onNavigateTo={onNavigateTo}
                    />
                  ))}
                </div>
              </>
            )}

            {incoming.length > 0 && (
              <>
                <div className="px-4 pt-3 pb-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Incoming ({incoming.length})
                  </span>
                </div>
                <div className="divide-y divide-border/50">
                  {incoming.map((e, i) => (
                    <ConnectionRow
                      key={i}
                      edge={e}
                      peerNode={findNode(e.from)}
                      onNavigateTo={onNavigateTo}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
