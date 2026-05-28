import React from "react";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";

// --- Callout Component ---
interface CalloutProps {
  children: React.ReactNode;
  type?: "default" | "info" | "warning" | "error" | "success";
  title?: string;
  className?: string;
}

export function Callout({
  children,
  type = "default",
  title,
  className,
}: CalloutProps) {
  const icons = {
    default: Info,
    info: Info,
    warning: AlertTriangle,
    error: XCircle,
    success: CheckCircle,
  };

  const Icon = icons[type];

  const styles = {
    default: "bg-secondary/50 border-secondary text-foreground",
    info: "bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-300",
    warning:
      "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300",
    error: "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-300",
    success:
      "bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-300",
  };

  return (
    <div
      className={cn(
        "my-6 flex items-start gap-3 rounded-lg border p-4",
        styles[type],
        className
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        {title && <p className="mb-1 font-semibold">{title}</p>}
        <div className="text-sm [&>p]:m-0">{children}</div>
      </div>
    </div>
  );
}

// --- Card Component ---
interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        "my-6 rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md",
        className
      )}
    >
      {children}
    </div>
  );
}

// --- Steps Component ---
interface StepsProps {
  children: React.ReactNode;
}

export function Steps({ children }: StepsProps) {
  return (
    <div className="ml-4 mb-12 border-l pl-8 [counter-reset:step] space-y-8">
      {children}
    </div>
  );
}

interface StepProps {
  children: React.ReactNode;
  title: string;
}

export function Step({ children, title }: StepProps) {
  return (
    <div className="relative">
      <div className="absolute -left-[41px] top-1 flex h-6 w-6 items-center justify-center rounded-full border bg-background text-xs font-bold [counter-increment:step] content-[counter(step)]"></div>
      <h3 className="mb-2 text-base font-semibold tracking-tight">{title}</h3>
      <div className="text-muted-foreground">{children}</div>
    </div>
  );
}
