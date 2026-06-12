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
    <aside className="w-64 shrink-0 h-screen flex flex-col border-r border-border bg-card/30 backdrop-blur-sm sticky top-0 z-20">

      {/* Brand */}
      <div className="px-5 pt-6 pb-5 border-b border-border">
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="w-7 h-7 rounded-lg bg-success/15 border border-success/25 flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4 text-success" />
          </div>
          <span className="font-bold text-foreground tracking-tight text-base">MarketMind</span>
        </div>
        <p className="text-xs text-muted-foreground font-mono pl-[1px]">
          Project Artha · v0.4.1
        </p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Navigation
        </p>
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-success/10 text-success font-medium border border-success/15"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent border border-transparent"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              {active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-success shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-border space-y-1">
        <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse shrink-0" />
          <span className="text-xs text-muted-foreground">System Operational</span>
        </div>
        <Link
          href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent border border-transparent transition-colors"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
