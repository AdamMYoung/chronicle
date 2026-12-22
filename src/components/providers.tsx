"use client";

import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { DriveAutoSync } from "@/components/drive-sync";

function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* offline support is a nice-to-have */
    });
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        {children}
        {/* Near the thumb, so Undo is easy to reach, and clear of the tabs. */}
        <Toaster position="bottom-center" mobileOffset={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }} richColors />
        <ServiceWorker />
        <DriveAutoSync />
      </TooltipProvider>
    </ThemeProvider>
  );
}
