import Link from "next/link";
import type { ReactNode } from "react";
import type { SessionUser } from "@/lib/auth";
import { hasAnyPermission, roleHomeRoutes, type Permission } from "@agrovest/permissions";
import { LogoutButton } from "./logout-button";

interface NavItem {
  href: string;
  label: string;
  mark: string;
  roles?: readonly SessionUser["role"][];
  permissions?: readonly Permission[];
}

const navigation: NavItem[] = [
  {
    href: "/portal/investor",
    label: "Investor portfolio",
    mark: "IN",
    roles: ["INVESTOR", "INVESTOR_ORGANISATION_REPRESENTATIVE"],
  },
  {
    href: "/portal/farm",
    label: "Field operations",
    mark: "FM",
    permissions: ["field-log:create"],
  },
  {
    href: "/portal/supervisor",
    label: "Supervisor review",
    mark: "SV",
    permissions: ["field-log:review"],
  },
  {
    href: "/portal/operations",
    label: "Operations",
    mark: "OP",
    permissions: ["campaign:manage", "progress:publish"],
  },
  {
    href: "/portal/finance",
    label: "Finance",
    mark: "FN",
    permissions: ["ledger:read", "distribution:approve", "payout:execute"],
  },
  {
    href: "/portal/compliance",
    label: "Compliance",
    mark: "CP",
    permissions: ["kyc:review", "report:read-compliance"],
  },
  {
    href: "/portal/support",
    label: "Support",
    mark: "SP",
    permissions: ["support:create"],
  },
  {
    href: "/portal/executive",
    label: "Executive view",
    mark: "EX",
    permissions: ["report:read-executive"],
  },
  {
    href: "/portal/auditor",
    label: "Audit",
    mark: "AU",
    permissions: ["audit:read"],
  },
  {
    href: "/portal/admin",
    label: "Administration",
    mark: "AD",
    permissions: ["user:manage", "settings:manage"],
  },
  { href: "/portal/account", label: "Account & security", mark: "AC" },
];

export function PortalShell({ session, children }: { session: SessionUser; children: ReactNode }) {
  const items = navigation.filter((item) => {
    if (item.roles) return item.roles.includes(session.role);
    if (item.permissions) return hasAnyPermission(session.role, item.permissions);
    return true;
  });
  return (
    <div className="portal">
      <aside className="portal-sidebar">
        <div className="portal-sidebar__identity">
          <strong>{session.name}</strong>
          <span>{session.role.replaceAll("_", " ")}</span>
        </div>
        <nav className="portal-nav" aria-label="Portal navigation">
          <Link href={roleHomeRoutes[session.role]}>
            <span className="portal-nav__mark">HM</span>
            Home
          </Link>
          {items.map((item) => (
            <Link key={item.href} href={item.href}>
              <span className="portal-nav__mark">{item.mark}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <LogoutButton />
      </aside>
      <div className="portal-main">{children}</div>
    </div>
  );
}
