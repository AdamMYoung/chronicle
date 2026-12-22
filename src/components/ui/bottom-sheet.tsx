"use client";

import { Drawer } from "@base-ui/react/drawer";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/**
 * A panel that comes up from the bottom (or in from the right) and can be
 * dragged away. It sits above toasts, so a message never covers a choice. It also closes with its Close button, Escape, or a tap outside.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  side = "down",
  keepOnOutsideTap,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  side?: "down" | "right";
  /** Only close on purpose: for a sheet that is doing something. */
  keepOnOutsideTap?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const down = side === "down";
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection={side} disablePointerDismissal={keepOnOutsideTap}>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-[1000000000] bg-black/40 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
        <Drawer.Viewport className={cn("fixed inset-0 z-[1000000000] flex", down ? "items-end justify-center" : "justify-end")}>
          <Drawer.Popup
            data-slot="bottom-sheet"
            className={cn(
              "relative flex flex-col bg-popover text-popover-foreground shadow-2xl outline-none transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*280ms)] data-swiping:duration-0",
              down
                ? "max-h-[88dvh] w-full max-w-lg [transform:translateY(var(--drawer-swipe-movement-y,0px))] rounded-t-3xl data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)]"
                : "h-full w-72 max-w-[85vw] [transform:translateX(var(--drawer-swipe-movement-x,0px))] data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)]",
            )}
          >
            {down && <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30" />}
            <Drawer.Content className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]", !down && "p-4", className)}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1 pt-1.5">
                  <Drawer.Title className="text-lg leading-snug font-semibold">{title}</Drawer.Title>
                  {description && <Drawer.Description className="mt-0.5 text-sm text-muted-foreground">{description}</Drawer.Description>}
                </div>
                <Drawer.Close render={<Button variant="ghost" className="-mr-2 size-11 shrink-0" />} aria-label="Close">
                  <XIcon />
                </Drawer.Close>
              </div>
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** A big row in a sheet of choices. */
export const sheetRow =
  "flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 text-left text-base font-medium transition-colors outline-none hover:bg-accent active:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5 [&_svg]:shrink-0";
