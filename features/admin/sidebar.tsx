"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Star,
  FileText,
  Images,
  Siren,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/constants";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/cms", label: "CMS", icon: FileText },
  { href: "/admin/banners", label: "Banners", icon: Images },
  { href: "/admin/settings", label: "Site Status", icon: Siren },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Shared admin navigation. Rendered both in the fixed desktop sidebar and
 * inside the mobile Sheet. `onNavigate` lets the Sheet close on selection.
 */
export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="font-serif text-xl font-semibold text-foreground"
        >
          {BRAND.name}
          <span className="ml-2 align-middle text-xs font-normal text-muted-foreground">
            Admin
          </span>
        </Link>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-3">
        {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "tap-target flex items-center gap-3 rounded-md px-3 text-base font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 text-xs text-muted-foreground">
        Developed by {BRAND.developer}
      </div>
    </div>
  );
}
