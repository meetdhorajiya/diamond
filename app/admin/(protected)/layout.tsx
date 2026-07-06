import Link from "next/link";
import { redirect } from "next/navigation";
import { TriangleAlert } from "lucide-react";

import { getAdminSession } from "@/lib/admin/session";
import { getSiteSettings } from "@/services/settings";
import { AdminSidebar } from "@/features/admin/sidebar";
import { MobileSidebar } from "@/features/admin/mobile-sidebar";
import { LogoutButton } from "@/features/admin/logout-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { maintenanceMode } = await getSiteSettings();

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="sticky top-0 h-dvh overflow-y-auto">
          <AdminSidebar />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur md:px-6">
          <MobileSidebar />

          <div className="ml-auto flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Avatar className="size-9">
                <AvatarFallback>{initials(session.name)}</AvatarFallback>
              </Avatar>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium leading-tight">{session.name}</p>
                <p className="text-xs capitalize text-muted-foreground">{session.role}</p>
              </div>
            </div>
            <LogoutButton />
          </div>
        </header>

        {maintenanceMode && (
          <Link
            href="/admin/settings"
            className="flex items-center gap-2 bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground transition-opacity hover:opacity-90 md:px-6"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
            <span>
              The storefront is frozen — customers can&apos;t shop.{" "}
              <span className="underline underline-offset-2">Bring it back online</span>
            </span>
          </Link>
        )}

        <main className="flex-1 px-4 py-6 md:px-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}
