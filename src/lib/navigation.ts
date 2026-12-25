import type { ModuleKey } from "./types";

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  iconColorClass?: string;
  moduleKey?: ModuleKey;
}

export interface NavGroup {
  title?: string;
  dotColorClass?: string;
  items: NavItem[];
}

export const MODULE_LABELS: Record<ModuleKey, string> = {
  finance: "Finance (Budget, Finances, Bills, Savings & Loans)",
  tasks: "Productivity (Goals, Tasks, Planner, Calendar, Reminders & Notes)",
  health: "Health Tracker",
  cycle: "Cycle Tracker",
  spiritual: "Spiritual Reflection",
};

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ label: "Dashboard", href: "/", icon: "grid_view" }],
  },
  {
    title: "Spending & Bills",
    dotColorClass: "bg-module-finance",
    items: [
      {
        label: "Budget",
        href: "/budget",
        icon: "pie_chart",
        iconColorClass: "text-module-finance",
        moduleKey: "finance",
      },
      {
        label: "Finances",
        href: "/finances",
        icon: "account_balance_wallet",
        iconColorClass: "text-module-finance",
        moduleKey: "finance",
      },
      {
        label: "Bills",
        href: "/bills",
        icon: "receipt_long",
        iconColorClass: "text-module-finance",
        moduleKey: "finance",
      },
    ],
  },
  {
    title: "Savings & Loans",
    dotColorClass: "bg-module-finance",
    items: [
      {
        label: "Savings",
        href: "/savings",
        icon: "savings",
        iconColorClass: "text-module-finance",
        moduleKey: "finance",
      },
      {
        label: "Loans",
        href: "/loans",
        icon: "credit_score",
        iconColorClass: "text-module-finance",
        moduleKey: "finance",
      },
    ],
  },
  {
    title: "Tasks & Planning",
    dotColorClass: "bg-module-tasks",
    items: [
      {
        label: "Goals",
        href: "/goals",
        icon: "flag",
        iconColorClass: "text-module-tasks",
        moduleKey: "tasks",
      },
      {
        label: "Tasks",
        href: "/tasks",
        icon: "check_circle",
        iconColorClass: "text-module-tasks",
        moduleKey: "tasks",
      },
      {
        label: "Planner",
        href: "/planner",
        icon: "event_note",
        iconColorClass: "text-module-planner",
        moduleKey: "tasks",
      },
      {
        label: "Calendar",
        href: "/calendar",
        icon: "calendar_month",
        iconColorClass: "text-module-planner",
        moduleKey: "tasks",
      },
    ],
  },
  {
    title: "Notes & Alerts",
    dotColorClass: "bg-module-notes",
    items: [
      {
        label: "Reminders",
        href: "/reminders",
        icon: "alarm",
        iconColorClass: "text-module-planner",
        moduleKey: "tasks",
      },
      {
        label: "Notes",
        href: "/notes",
        icon: "description",
        iconColorClass: "text-module-notes",
        moduleKey: "tasks",
      },
      {
        label: "Letters",
        href: "/letters",
        icon: "mail",
        iconColorClass: "text-module-notes",
      },
    ],
  },
  {
    title: "Wellbeing",
    dotColorClass: "bg-module-health",
    items: [
      {
        label: "Health",
        href: "/health",
        icon: "favorite",
        iconColorClass: "text-module-health",
        moduleKey: "health",
      },
      {
        label: "Cycle Tracker",
        href: "/cycle",
        icon: "water_drop",
        iconColorClass: "text-module-health",
        moduleKey: "cycle",
      },
      {
        label: "Spiritual",
        href: "/spiritual",
        icon: "auto_awesome",
        iconColorClass: "text-module-spiritual",
        moduleKey: "spiritual",
      },
    ],
  },
];

export const MOBILE_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", icon: "grid_view" },
  { label: "Finances", href: "/finances", icon: "account_balance_wallet", moduleKey: "finance" },
  { label: "Budget", href: "/budget", icon: "pie_chart", moduleKey: "finance" },
  { label: "Tasks", href: "/tasks", icon: "check_circle", moduleKey: "tasks" },
];

const ROUTE_MODULE_MAP: Record<string, ModuleKey> = {
  "/budget": "finance",
  "/finances": "finance",
  "/bills": "finance",
  "/savings": "finance",
  "/loans": "finance",
  "/goals": "tasks",
  "/tasks": "tasks",
  "/planner": "tasks",
  "/calendar": "tasks",
  "/reminders": "tasks",
  "/notes": "tasks",
  "/health": "health",
  "/cycle": "cycle",
  "/spiritual": "spiritual",
};

export function getModuleKeyForPath(pathname: string): ModuleKey | null {
  const clean = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  if (clean in ROUTE_MODULE_MAP) {
    return ROUTE_MODULE_MAP[clean];
  }
  for (const [route, key] of Object.entries(ROUTE_MODULE_MAP)) {
    if (clean.startsWith(`${route}/`)) {
      return key;
    }
  }
  return null;
}
