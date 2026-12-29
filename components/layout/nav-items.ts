import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Truck,
  ShoppingBag,
  ArrowLeftRight,
  Receipt,
  BarChart3,
  UserCog,
  ClipboardList,
  GitBranch,
  PackageSearch,
  TrendingDown,
  Route,
  Layers,
  ShieldAlert,
  Banknote,
  Newspaper,
  Globe,
  type LucideIcon,
} from "lucide-react";
import type { Plan } from "@/lib/plans";

/**
 * Sidebar sections. Twenty-one links in one flat list is a wall, and the
 * things people reach for hourly sit next to things they open once a month.
 * Grouping costs nothing and makes the list scannable.
 */
export type NavGroup = "Operate" | "Analyse" | "Administer";

export const NAV_GROUP_ORDER: NavGroup[] = ["Operate", "Analyse", "Administer"];

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
  /** Minimum plan required to see this item. Defaults to "STARTER" (always visible). */
  minPlan?: Plan;
  /** Section heading. Dashboard is deliberately ungrouped and sits on top. */
  group?: NavGroup;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
  },
  {
    label: "Point of Sale",
    href: "/pos",
    icon: ShoppingCart,
    roles: ["MANAGER", "CASHIER"],
    group: "Operate",
  },
  {
    label: "Inventory",
    href: "/inventory",
    icon: Package,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
    group: "Operate",
  },
  {
    label: "Customers",
    href: "/customers",
    icon: Users,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
    group: "Operate",
  },
  {
    label: "Suppliers",
    href: "/suppliers",
    icon: Truck,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
    group: "Operate",
  },
  {
    label: "Purchases",
    href: "/purchases",
    icon: ShoppingBag,
    roles: ["ADMIN", "MANAGER"],
    group: "Operate",
  },
  {
    label: "Transfers",
    href: "/transfers",
    icon: ArrowLeftRight,
    roles: ["ADMIN", "MANAGER"],
    group: "Operate",
  },
  {
    label: "Expenses",
    href: "/expenses",
    icon: Receipt,
    roles: ["ADMIN", "MANAGER"],
    group: "Operate",
  },
  {
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: ["ADMIN", "MANAGER"],
    group: "Analyse",
  },
  {
    label: "Reorder Alerts",
    href: "/insights/reorder",
    icon: PackageSearch,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "GROWTH",
    group: "Analyse",
  },
  {
    label: "Overstock",
    href: "/insights/overstock",
    icon: TrendingDown,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "Transfer Hints",
    href: "/insights/transfer-recommendations",
    icon: Route,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    // "ABC analysis" is the textbook name and means nothing to a shopkeeper,
    // which is the audience here. The page itself already leads with plain
    // language, so the way in should match it.
    label: "Product Classification",
    href: "/insights/abc",
    icon: Layers,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "Anomaly Alerts",
    href: "/insights/anomalies",
    icon: ShieldAlert,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "Cash Flow",
    href: "/insights/cash-flow",
    icon: Banknote,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "AI Briefing",
    href: "/insights/briefing",
    icon: Newspaper,
    roles: ["ADMIN"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "Market",
    href: "/insights/market",
    icon: Globe,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
    group: "Analyse",
  },
  {
    label: "Employees",
    href: "/admin/employees",
    icon: UserCog,
    roles: ["ADMIN"],
    group: "Administer",
  },
  {
    label: "Audit Log",
    href: "/admin/audit-log",
    icon: ClipboardList,
    roles: ["ADMIN"],
    group: "Administer",
  },
  {
    label: "Branches",
    href: "/admin/branches",
    icon: GitBranch,
    roles: ["ADMIN"],
    group: "Administer",
  },
];

export const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/pos": "Point of Sale",
  "/inventory": "Inventory",
  "/customers": "Customers",
  "/suppliers": "Suppliers",
  "/purchases": "Purchases",
  "/transfers": "Transfers",
  "/expenses": "Expenses",
  "/reports": "Reports",
  "/insights/reorder": "Reorder Alerts",
  "/insights/overstock": "Overstock",
  "/insights/transfer-recommendations": "Transfer Hints",
  "/insights/abc": "Product Classification",
  "/insights/anomalies": "Anomaly Alerts",
  "/insights/cash-flow": "Cash Flow",
  "/insights/briefing": "AI Briefing",
  "/insights/market": "Market Intelligence",
  "/admin/employees": "Employees",
  "/admin/audit-log": "Audit Log",
  "/admin/branches": "Branches",
  "/settings/profile": "Settings",
  "/settings/organization": "Settings",
  "/settings/billing": "Settings",
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  CASHIER: "Cashier",
};
