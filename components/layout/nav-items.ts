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

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
  /** Minimum plan required to see this item. Defaults to "STARTER" (always visible). */
  minPlan?: Plan;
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
  },
  {
    label: "Inventory",
    href: "/inventory",
    icon: Package,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
  },
  {
    label: "Customers",
    href: "/customers",
    icon: Users,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
  },
  {
    label: "Suppliers",
    href: "/suppliers",
    icon: Truck,
    roles: ["ADMIN", "MANAGER", "CASHIER"],
  },
  {
    label: "Purchases",
    href: "/purchases",
    icon: ShoppingBag,
    roles: ["ADMIN", "MANAGER"],
  },
  {
    label: "Transfers",
    href: "/transfers",
    icon: ArrowLeftRight,
    roles: ["ADMIN", "MANAGER"],
  },
  {
    label: "Expenses",
    href: "/expenses",
    icon: Receipt,
    roles: ["ADMIN", "MANAGER"],
  },
  {
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: ["ADMIN", "MANAGER"],
  },
  {
    label: "Reorder Alerts",
    href: "/insights/reorder",
    icon: PackageSearch,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "GROWTH",
  },
  {
    label: "Overstock",
    href: "/insights/overstock",
    icon: TrendingDown,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
  },
  {
    label: "Transfer Hints",
    href: "/insights/transfer-recommendations",
    icon: Route,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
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
  },
  {
    label: "Anomaly Alerts",
    href: "/insights/anomalies",
    icon: ShieldAlert,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
  },
  {
    label: "Cash Flow",
    href: "/insights/cash-flow",
    icon: Banknote,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
  },
  {
    label: "AI Briefing",
    href: "/insights/briefing",
    icon: Newspaper,
    roles: ["ADMIN"],
    minPlan: "ENTERPRISE",
  },
  {
    label: "Market",
    href: "/insights/market",
    icon: Globe,
    roles: ["ADMIN", "MANAGER"],
    minPlan: "ENTERPRISE",
  },
  {
    label: "Employees",
    href: "/admin/employees",
    icon: UserCog,
    roles: ["ADMIN"],
  },
  {
    label: "Audit Log",
    href: "/admin/audit-log",
    icon: ClipboardList,
    roles: ["ADMIN"],
  },
  {
    label: "Branches",
    href: "/admin/branches",
    icon: GitBranch,
    roles: ["ADMIN"],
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
