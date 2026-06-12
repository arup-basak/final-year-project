"use client";

import { RefreshCw } from "lucide-react";
import { NODE_COLORS } from "./entity-relationship-graph";

export type NodeType = "commodity" | "macro" | "company" | "person" | "sector";
export type EdgeKind  = "factual" | "causal";

export const ALL_NODE_TYPES: NodeType[] = ["commodity", "macro", "company", "person", "sector"];

// ui-facing fill/stroke (matches page colour map)
const TYPE_COLORS: Record<NodeType, { fill: string; stroke: string }> = {
  commodity: { fill: NODE_COLORS["commodity"]!.background, stroke: NODE_COLORS["commodity"]!.border },
  macro:     { fill: NODE_COLORS["macro"]!.background,     stroke: NODE_COLORS["macro"]!.border     },
  company:   { fill: NODE_COLORS["company"]!.background,   stroke: NODE_COLORS["company"]!.border   },
  person:    { fill: NODE_COLORS["person"]!.background,    stroke: NODE_COLORS["person"]!.border    },
  sector:    { fill: NODE_COLORS["sector"]!.background,    stroke: NODE_COLORS["sector"]!.border    },
};

interface Props {
  activeTypes: Set<NodeType>;
  onToggleType: (t: NodeType) => void;
  activeKinds: Set<EdgeKind>;
  onToggleKind: (k: EdgeKind) => void;
  physicsEnabled: boolean;
  onTogglePhysics: () => void;
  isFetching: boolean;
  onRefresh: () => void;
  nodeCountByType: Record<string, number>;
}

export function GraphControls({
  activeTypes,
  onToggleType,
  activeKinds,
  onToggleKind,
  physicsEnabled,
  onTogglePhysics,
  isFetching,
  onRefresh,
  nodeCountByType,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {/* Node type filters */}
      <div className="flex flex-wrap gap-3">
        {ALL_NODE_TYPES.map((type) => {
          const active = activeTypes.has(type);
          const c = TYPE_COLORS[type];
          return (
            <button
              key={type}
              onClick={() => onToggleType(type)}
              className={`flex items-center gap-1.5 text-xs transition-opacity ${active ? "opacity-100" : "opacity-35"}`}
            >
              <span
                className="w-3 h-3 rounded-full border shrink-0"
                style={{ background: c.fill, borderColor: c.stroke }}
              />
              <span className={`capitalize ${active ? "text-foreground" : "text-muted-foreground"}`}>
                {type}
              </span>
              <span className="font-mono text-muted-foreground/60">
                ({nodeCountByType[type] ?? 0})
              </span>
            </button>
          );
        })}
      </div>

      <div className="h-4 w-px bg-border shrink-0" />

      {/* Edge kind toggles */}
      <div className="flex gap-1.5">
        {(["factual", "causal"] as EdgeKind[]).map((kind) => (
          <button
            key={kind}
            onClick={() => onToggleKind(kind)}
            className={`text-xs px-2.5 py-0.5 rounded border capitalize transition-colors ${
              activeKinds.has(kind)
                ? "border-border bg-muted text-foreground"
                : "border-border/30 text-muted-foreground/40"
            }`}
          >
            {kind}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-border shrink-0" />

      {/* Physics + Refresh */}
      <div className="flex gap-1.5">
        <button
          onClick={onTogglePhysics}
          className="text-xs px-2.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground transition-colors"
        >
          {physicsEnabled ? "Freeze layout" : "Re-simulate"}
        </button>
        <button
          onClick={onRefresh}
          disabled={isFetching}
          title="Refresh graph data"
          className="flex items-center gap-1 text-xs px-2.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
        >
          <RefreshCw className={`w-3 h-3 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>
    </div>
  );
}
