"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, Menu, NotebookPen, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useLongPress } from "@/hooks/use-long-press";
import { LogSheet } from "@/features/diary/log-sheet";
import { MENU, SETTINGS_ITEM, TABS_LEFT, TABS_RIGHT, isActive, type NavItem } from "./nav";
import { ThemeToggle } from "./theme-toggle";
import { SyncStatus } from "@/features/sync/sync-status";
import { DriveSyncBanner } from "@/features/sync/drive-sync";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <NotebookPen className="size-4" />
      </span>
      <span className="text-lg">Chronicle</span>
    </Link>
  );
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="grid gap-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                active && "bg-accent text-accent-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-6">
      {MENU.map((group) => (
        <div key={group.title ?? "main"}>
          {group.title && <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">{group.title}</p>}
          <NavLinks items={group.items} onNavigate={onNavigate} />
        </div>
      ))}
      <div className="mt-auto grid gap-2">
        <NavLinks items={[SETTINGS_ITEM]} onNavigate={onNavigate} />
        <SyncStatus />
      </div>
    </nav>
  );
}

const MOBILE_TABS: NavItem[] = [...TABS_LEFT, { href: "/log/", label: "Log", icon: Plus }, ...TABS_RIGHT];

/** Pages reached from another page, so they need a way back. */
const HAS_BACK = ["/voice", "/report", "/story", "/results", "/plans", "/setup"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  // Hold the plus to go straight to talking.
  const hold = useLongPress(() => router.push("/voice/"));
  // Pages below a tab get a way back: a home-screen app has no browser buttons.
  const inner = pathname.split("/").filter(Boolean).length > 1 || HAS_BACK.some((p) => pathname.startsWith(p));
  const back = () => (window.history.length > 1 ? router.back() : router.push("/"));

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <Brand />
        <Button className="h-11 text-base" render={<Link href="/log/" />} nativeButton={false}>
          <Plus /> Log something
        </Button>
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden">
          {inner ? (
            <Button variant="ghost" className="-ml-3 h-11 gap-1 pr-4 pl-2 text-base font-medium" onClick={back}>
              <ChevronLeft className="size-5" /> Back
            </Button>
          ) : (
            <Brand />
          )}
          <div className="-mr-2 flex items-center gap-1">
            <ThemeToggle />
            <Button variant="ghost" size="icon-lg" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu className="size-5" />
            </Button>
          </div>
        </header>
        <BottomSheet side="right" open={open} onOpenChange={setOpen} title="Menu">
          <SidebarContent onNavigate={() => setOpen(false)} />
        </BottomSheet>
        <LogSheet open={logOpen} onOpenChange={setLogOpen} />

        <div className="no-print hidden justify-end px-8 pt-4 lg:flex">
          <ThemeToggle />
        </div>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 sm:px-6 lg:px-8">
          <DriveSyncBanner />
          <div key={pathname} className="animate-in duration-200 fade-in-0">
            {children}
          </div>
        </main>

        <footer className="no-print mx-auto w-full max-w-5xl px-4 pt-10 pb-28 text-xs text-muted-foreground sm:px-6 lg:px-8 lg:pb-8">
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t pt-4">
            <span>Chronicle · free and open source · not medical advice</span>
            <Link href="/privacy/" className="hover:text-foreground hover:underline">
              Privacy
            </Link>
            <Link href="/terms/" className="hover:text-foreground hover:underline">
              Terms
            </Link>
            <a href="https://github.com/AdamMYoung/chronicle" target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
              GitHub
            </a>
            <span>
              Made with{" "}
              <span role="img" aria-label="love">
                ❤️
              </span>{" "}
              by{" "}
              <a href="https://adammyoung.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                Adam Young
              </a>
            </span>
          </div>
        </footer>

        {/* Mobile bottom tabs */}
        <nav
          aria-label="Quick"
          className="no-print fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <ul className="grid grid-cols-5">
            {MOBILE_TABS.map((item) => {
              const active = isActive(pathname, item);
              const isLog = item.href === "/log/";
              return (
                <li key={item.href} className="flex justify-center">
                  <Link
                    href={item.href}
                    draggable={false}
                    {...(isLog
                      ? {
                          ...hold,
                          onClick: (e: React.MouseEvent) => {
                            // The full page is still there for opening in a new tab.
                            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                            e.preventDefault();
                            setLogOpen(true);
                          },
                        }
                      : {
                          // Tapping the tab you are on goes back to the top.
                          onClick: (e: React.MouseEvent) => {
                            if (pathname !== item.href) return;
                            e.preventDefault();
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          },
                        })}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "touch-row flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-transform active:scale-90",
                      active && "text-primary",
                    )}
                  >
                    {isLog ? (
                      <span className="-mt-5 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
                        <Plus className="size-6" />
                      </span>
                    ) : (
                      <item.icon className="size-5" />
                    )}
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
