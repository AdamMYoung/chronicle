"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { DriveAutoSync } from "@/features/sync/drive-sync";
import { KeepStorage } from "@/features/safety/storage";
import { THEME_COLOR } from "@/lib/site";

function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((sw) => sw.active?.postMessage("save-rest"))
      .catch(() => {
        /* offline support is a nice-to-have */
      });
  }, []);
  return null;
}

/**
 * Colours the browser's bars to match the theme in use. The tags in the page
 * follow the device's setting, which is wrong once someone picks the other theme.
 * Browsers use the first tag that applies, so ours goes ahead of those.
 */
function ThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = resolvedTheme === "dark" ? THEME_COLOR.dark : THEME_COLOR.light;
    document.head.prepend(meta);
    return () => meta.remove();
  }, [resolvedTheme]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ThemeColor />
      <TooltipProvider>
        {children}
        {/* Near the thumb, so Undo is easy to reach, and clear of the tabs. */}
        <Toaster position="bottom-center" mobileOffset={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }} richColors />
        <ServiceWorker />
        <DriveAutoSync />
        <KeepStorage />
      </TooltipProvider>
    </ThemeProvider>
  );
}
