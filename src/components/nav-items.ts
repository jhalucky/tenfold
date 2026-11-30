import type { Action } from "@/lib/permissions/can";

export const NAV_ITEMS = [
  { href: "/attendance", key: "punch", actions: ["attendance:read"] },
  {
    href: "/team",
    key: "team",
    actions: ["attendance:read_team", "employee:read"],
  },
  { href: "/employees", key: "employees", actions: ["employee:read"] },
  { href: "/holidays", key: "holidays", actions: ["holiday:read"] },
  { href: "/shifts", key: "shifts", actions: ["shift:read"] },
  { href: "/payslips", key: "payslips", actions: ["payslip:read"] },
  { href: "/organization", key: "organization", actions: ["organization:read"] },
  { href: "/sites", key: "sites", actions: ["site:read"] },
] as const satisfies ReadonlyArray<{
  href: string;
  key:
    | "punch"
    | "team"
    | "employees"
    | "holidays"
    | "shifts"
    | "payslips"
    | "organization"
    | "sites";
  actions: readonly Action[];
}>;

export type NavItem = (typeof NAV_ITEMS)[number];
