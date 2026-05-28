import { GRAPH_NODES, GRAPH_EDGES } from "@/lib/mock-data";

const NODE_COLORS: Record<string, { fill: string; stroke: string; text: string }> = {
  commodity: { fill: "#78350f", stroke: "#f59e0b", text: "#fbbf24" },
  macro: { fill: "#1e3a5f", stroke: "#3b82f6", text: "#60a5fa" },
  company: { fill: "#052e16", stroke: "#22c55e", text: "#4ade80" },
  person: { fill: "#3b0764", stroke: "#a855f7", text: "#c084fc" },
};

const EDGE_COLORS: Record<string, string> = {
  positive: "#22c55e",
  negative: "#ef4444",
  neutral: "#6b7280",
};

const NODE_RADIUS = 18;

export default function KnowledgeGraphPage() {
  return (
    <div>
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <h1 className="font-bold text-lg text-foreground">Knowledge Graph</h1>
        <p className="text-xs text-muted-foreground">
          Indian Economy directed graph G(V, E) · Weighted causal relationships
        </p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Graph visualization */}
        <div className="rounded-xl border border-border bg-card/40 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground text-sm">Entity Relationship Graph</h2>
            <div className="flex gap-4">
              {Object.entries(NODE_COLORS).map(([type, c]) => (
                <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground capitalize">
                  <span
                    className="w-3 h-3 rounded-full border"
                    style={{ background: c.fill, borderColor: c.stroke }}
                  />
                  {type}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-background/50 overflow-hidden">
            <svg
              viewBox="0 0 900 480"
              width="100%"
              className="block"
              style={{ minHeight: 320 }}
            >
              {/* Edges */}
              {GRAPH_EDGES.map((edge) => {
                const from = GRAPH_NODES.find((n) => n.id === edge.from);
                const to = GRAPH_NODES.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const color = EDGE_COLORS[edge.direction];
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const len = Math.sqrt(dx * dx + dy * dy);
                const ux = dx / len;
                const uy = dy / len;
                const x1 = from.x + ux * NODE_RADIUS;
                const y1 = from.y + uy * NODE_RADIUS;
                const x2 = to.x - ux * (NODE_RADIUS + 6);
                const y2 = to.y - uy * (NODE_RADIUS + 6);
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                const strokeW = 1 + edge.weight * 2;

                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <defs>
                      <marker
                        id={`arrow-${edge.from}-${edge.to}`}
                        markerWidth="6"
                        markerHeight="6"
                        refX="5"
                        refY="3"
                        orient="auto"
                      >
                        <path d="M0,0 L0,6 L6,3 z" fill={color} opacity="0.7" />
                      </marker>
                    </defs>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={color}
                      strokeWidth={strokeW}
                      strokeOpacity="0.4"
                      markerEnd={`url(#arrow-${edge.from}-${edge.to})`}
                    />
                    <text
                      x={mx}
                      y={my - 4}
                      textAnchor="middle"
                      fontSize="8"
                      fill={color}
                      opacity="0.6"
                    >
                      {edge.weight.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {GRAPH_NODES.map((node) => {
                const c = NODE_COLORS[node.type] ?? NODE_COLORS.company!;
                return (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={NODE_RADIUS}
                      fill={c.fill}
                      stroke={c.stroke}
                      strokeWidth="1.5"
                      opacity="0.9"
                    />
                    <text
                      x={node.x}
                      y={node.y + NODE_RADIUS + 12}
                      textAnchor="middle"
                      fontSize="9"
                      fill={c.text}
                      fontFamily="monospace"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Edge legend */}
          <div className="flex gap-4 mt-3">
            {Object.entries(EDGE_COLORS).map(([dir, color]) => (
              <div key={dir} className="flex items-center gap-1.5 text-xs text-muted-foreground capitalize">
                <div className="w-8 h-px" style={{ background: color, opacity: 0.7 }} />
                {dir} impact
              </div>
            ))}
            <span className="text-xs text-muted-foreground ml-2">· Line weight = relationship strength</span>
          </div>
        </div>

        {/* Entity table */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Nodes */}
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground">Entities (Vertices)</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{GRAPH_NODES.length} nodes mapped</p>
            </div>
            <div className="overflow-y-auto max-h-80 divide-y divide-border">
              {GRAPH_NODES.map((node) => {
                const c = NODE_COLORS[node.type] ?? NODE_COLORS.company!;
                return (
                  <div key={node.id} className="px-5 py-3 flex items-center gap-3">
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
                  </div>
                );
              })}
            </div>
          </div>

          {/* Edges */}
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground">Relationships (Edges)</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{GRAPH_EDGES.length} weighted edges</p>
            </div>
            <div className="overflow-y-auto max-h-80 divide-y divide-border">
              {GRAPH_EDGES.map((edge) => {
                const from = GRAPH_NODES.find((n) => n.id === edge.from);
                const to = GRAPH_NODES.find((n) => n.id === edge.to);
                const color = EDGE_COLORS[edge.direction];
                return (
                  <div key={`${edge.from}-${edge.to}`} className="px-5 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-foreground">{from?.label}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-medium text-foreground">{to?.label}</span>
                      <span
                        className="ml-auto font-mono text-xs"
                        style={{ color }}
                      >
                        {edge.weight.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{edge.label}</span>
                      <span
                        className="text-xs px-1.5 py-0.5 rounded border ml-auto capitalize"
                        style={{ borderColor: `${color}40`, color }}
                      >
                        {edge.direction}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Graph stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Vertices", value: GRAPH_NODES.length },
            { label: "Total Edges", value: GRAPH_EDGES.length },
            {
              label: "Positive Relationships",
              value: GRAPH_EDGES.filter((e) => e.direction === "positive").length,
            },
            {
              label: "Negative Relationships",
              value: GRAPH_EDGES.filter((e) => e.direction === "negative").length,
            },
          ].map((s) => (
            <div key={s.label} className="p-4 rounded-xl border border-border bg-card/40 text-center">
              <div className="text-2xl font-bold font-mono text-foreground">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
