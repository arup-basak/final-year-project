"use client"

import { AlertTriangle, ArrowLeft, Home } from "lucide-react"

import { cn } from "../lib/utils"
import { Button } from "../native/button"

interface NotFoundProps {
  className?: string
  title?: string
  description?: string
  homeHref?: string
  showBackButton?: boolean
}

function NotFound({
  className,
  title = "Page Not Found",
  description = "The page you're looking for doesn't exist or may have been moved.",
  homeHref = "/",
  showBackButton = true,
}: NotFoundProps) {
  return (
    <div
      data-slot="not-found"
      className={cn(
        "relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background text-foreground",
        className
      )}
    >
      {/* Grid pattern */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[48px_48px]"
      />

      {/* Radial vignette over grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 60% at 50% 50%, transparent 0%, var(--background) 100%)",
        }}
      />

      {/* Ambient centre glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-125 w-125 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[100px]"
      />

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* 404 — layered for depth */}
        <div className="relative mb-4 select-none leading-none">
          {/* Ghost layer */}
          <span
            aria-hidden
            className="block font-mono font-black tracking-tighter text-foreground/6"
            style={{ fontSize: "clamp(96px, 16vw, 210px)" }}
          >
            404
          </span>

          {/* Gradient layer */}
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center font-mono font-black tracking-tighter"
            style={{
              fontSize: "clamp(96px, 16vw, 210px)",
              background:
                "linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 28%, transparent), color-mix(in oklch, var(--foreground) 6%, transparent))",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            404
          </span>
        </div>

        {/* Status chip */}
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 backdrop-blur-sm">
          <AlertTriangle className="size-3.5 shrink-0 text-warning" />
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Error 404 · Not Found
          </span>
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-2xl font-semibold tracking-tight">{title}</h1>

        {/* Description */}
        <p className="mb-10 max-w-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <a href={homeHref}>
              <Home />
              Return Home
            </a>
          </Button>

          {showBackButton && (
            <Button
              variant="outline"
              size="lg"
              onClick={() => globalThis.history?.back()}
            >
              <ArrowLeft />
              Go Back
            </Button>
          )}
        </div>
      </div>

      {/* Bottom status indicator */}
      <div className="absolute inset-x-0 bottom-8 flex justify-center px-4">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-border/60 bg-card/50 px-4 py-1.5 backdrop-blur-sm">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            HTTP 404 · Resource unavailable
          </span>
        </div>
      </div>
    </div>
  )
}

export { NotFound }
export type { NotFoundProps }
