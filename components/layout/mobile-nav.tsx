"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Store, ShoppingBag, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/features/cart/cart-store";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";

/**
 * Bottom navigation bar for mobile - large tap targets, always-visible core
 * destinations for an elder-friendly experience.
 */
export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useSession();
  const { openLogin } = useAuthModal();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  // Hide on admin routes.
  if (pathname.startsWith("/admin")) return null;

  const items = [
    { label: "Home", href: "/", icon: Home },
    { label: "Shop", href: "/shop", icon: Store },
    { label: "Cart", href: "/cart", icon: ShoppingBag, badge: mounted ? count : 0 },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-4">
        {items.map(({ label, href, icon: Icon, badge }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex flex-col items-center gap-1 py-2.5 text-xs font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-6" />
              {label}
              {badge ? (
                <span className="absolute right-[22%] top-1 flex size-5 items-center justify-center rounded-full bg-gold text-[0.65rem] text-gold-foreground">
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => (user ? router.push("/profile") : openLogin())}
          className={cn(
            "flex flex-col items-center gap-1 py-2.5 text-xs font-medium",
            pathname === "/profile" ? "text-primary" : "text-muted-foreground",
          )}
        >
          <User className="size-6" />
          Profile
        </button>
      </div>
    </nav>
  );
}
