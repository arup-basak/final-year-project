"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart2,
  BookOpen,
  Brain,
  GitBranch,
  Globe,
  LayoutDashboard,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Overview",        href: "/",                icon: LayoutDashboard },
  { label: "Signal Feed",     href: "/signals",         icon: Activity        },
  { label: "Portfolio",       href: "/portfolio",       icon: BarChart2       },
  { label: "Knowledge Graph", href: "/knowledge-graph", icon: GitBranch       },
  { label: "Macro Monitor",   href: "/macro",           icon: Globe           },
  { label: "Research",        href: "/research",        icon: BookOpen        },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 h-screen flex flex-col border-r border-border bg-card/30 backdrop-blur-sm sticky top-0 z-20">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <Brain className="w-5 h-5 text-success" />
          <span className="font-bold text-foreground tracking-tight">MarketMind</span>
        </div>
        <span className="text-xs text-muted-foreground font-mono">Project Artha · v0.4.1</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-success/10 text-success font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-border">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs text-muted-foreground">System Operational</span>
        </div>
        <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
          <Settings className="w-4 h-4" />
          Settings
        </button>
      </div>
    </aside>
  );
}
