import { BookOpen, ChartSpline, ClipboardList, FileText, FlaskConical, History, House, Lightbulb, Milestone, Settings, Stethoscope, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Other pages that belong to this one, so it stays lit on them. */
  also?: string[];
};

const TODAY: NavItem = { href: "/", label: "Today", icon: House };
const HISTORY: NavItem = { href: "/history/", label: "History", icon: History, also: ["/calendar/"] };
const INSIGHTS: NavItem = { href: "/insights/", label: "Insights", icon: ChartSpline };
const DOCTOR: NavItem = { href: "/appointments/", label: "Doctor", icon: Stethoscope };
const REPORT: NavItem = { href: "/report/", label: "GP report", icon: FileText };
const STORY: NavItem = { href: "/story/", label: "My story", icon: Milestone };
const RESULTS: NavItem = { href: "/results/", label: "Test results", icon: FlaskConical };
const PLANS: NavItem = { href: "/plans/", label: "Diary plans", icon: ClipboardList };
export const SETTINGS_ITEM: NavItem = { href: "/settings/", label: "Settings", icon: Settings, also: ["/setup/"] };

/** The full menu: beside the page on a wide screen, behind the menu button on a phone. */
export const MENU: { title?: string; items: NavItem[] }[] = [
  { items: [TODAY, HISTORY, INSIGHTS, PLANS] },
  { title: "For my doctor", items: [{ ...DOCTOR, label: "Appointments" }, REPORT, STORY, RESULTS] },
  {
    title: "Learn",
    items: [
      { href: "/conditions/", label: "Conditions", icon: BookOpen },
      { href: "/guides/", label: "Guides", icon: Lightbulb },
    ],
  },
];

/** The tabs on a phone, either side of the plus. Doctor stays lit on everything it leads to. */
export const TABS_LEFT = [TODAY, HISTORY];
export const TABS_RIGHT = [INSIGHTS, { ...DOCTOR, also: [REPORT, STORY, RESULTS, PLANS].map((x) => x.href) }];

export function isActive(pathname: string, { href, also = [] }: NavItem) {
  if (href === "/") return pathname === "/";
  return [href, ...also].some((h) => pathname.startsWith(h.replace(/\/$/, "")));
}
