import {
  BookOpen,
  CalendarDays,
  ChartSpline,
  FileText,
  History,
  House,
  Lightbulb,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_MAIN: NavItem[] = [
  { href: "/", label: "Today", icon: House },
  { href: "/log/", label: "Log", icon: Plus },
  { href: "/history/", label: "History", icon: History },
  { href: "/calendar/", label: "Calendar", icon: CalendarDays },
  { href: "/insights/", label: "Insights", icon: ChartSpline },
  { href: "/report/", label: "GP report", icon: FileText },
];

export const NAV_LEARN: NavItem[] = [
  { href: "/conditions/", label: "Conditions", icon: BookOpen },
  { href: "/guides/", label: "Guides", icon: Lightbulb },
];

export const NAV_SETTINGS: NavItem = { href: "/settings/", label: "Settings & sync", icon: Settings };

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href.replace(/\/$/, ""));
}
