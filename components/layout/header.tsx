"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Gem, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/features/cart/cart-store";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Diamond Vault" },
  { href: "/categories", label: "Shapes" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Cart count that avoids hydration mismatch by rendering 0 until mounted. */
function useMountedCartCount() {
  const totalItems = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted ? totalItems : 0;
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const count = useMountedCartCount();
  const { user } = useSession();
  const { openLogin } = useAuthModal();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [menuOpen, setMenuOpen] = React.useState(false);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
    }
  };

  const goProfile = () => (user ? router.push("/profile") : openLogin());

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        {/* Mobile menu */}
        <div className="flex items-center gap-1 md:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle className="font-serif text-2xl">{BRAND.name}</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col px-2 pb-6">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "rounded-lg px-4 py-3 text-lg font-medium hover:bg-muted",
                      pathname === link.href && "text-primary",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2.5 leading-none" aria-label={`${BRAND.name} home`}>
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-gold shadow-sm transition-transform duration-300 group-hover:scale-105">
            <Gem className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="font-serif text-2xl font-semibold tracking-tight text-primary md:text-3xl">
              {BRAND.name}
            </span>
            <span className="text-[0.62rem] uppercase tracking-[0.22em] text-muted-foreground">
              {BRAND.tagline}
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-lg px-4 py-2 text-base font-medium transition-colors hover:text-primary",
                pathname === link.href
                  ? "text-primary after:absolute after:inset-x-4 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold"
                  : "text-foreground/80",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Search"
            onClick={() => setSearchOpen((v) => !v)}
          >
            {searchOpen ? <X /> : <Search />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Profile" onClick={goProfile}>
            <User />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Cart" asChild className="relative">
            <Link href="/cart">
              <ShoppingBag />
              {count > 0 && (
                <Badge
                  variant="gold"
                  className="absolute -right-1 -top-1 flex size-6 items-center justify-center p-0 text-xs"
                >
                  {count}
                </Badge>
              )}
            </Link>
          </Button>
        </div>
      </div>

      {/* Search bar */}
      {searchOpen && (
        <div className="border-t border-border bg-background">
          <form onSubmit={submitSearch} className="container-page flex items-center gap-2 py-3">
            <Search className="size-5 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Search by shape, carat, clarity, or GIA/IGI..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </div>
      )}
    </header>
  );
}
