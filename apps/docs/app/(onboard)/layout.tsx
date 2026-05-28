import React from "react";
import { Footer } from "@/components/landing/footer";
import { Navbar } from "@/components/landing/navbar";

export default function OnboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-success/30">
      <Navbar />
      {/* Ambient Background Lighting */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div
          className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-ambient-purple/20 blur-[120px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse"
          style={{ animationDuration: "4s" }}
        />
        <div
          className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-success/20 blur-[120px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse"
          style={{ animationDuration: "7s" }}
        />
        <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] bg-info/20 blur-[100px] rounded-full mix-blend-multiply dark:mix-blend-screen opacity-50" />
      </div>

      {/* Grid Background Pattern */}
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-[0.15] dark:opacity-[0.15]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          color: "var(--border)",
        }}
      ></div>

      <div className="relative z-10">
        {children}
        <Footer />
      </div>
    </div>
  );
}
