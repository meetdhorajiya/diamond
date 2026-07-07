import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { MaintenanceScreen } from "@/components/layout/maintenance-screen";
import { getSiteSettings } from "@/services/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // Emergency freeze: when the admin has taken the store offline, every
  // customer-facing page renders the maintenance screen instead. Toggling the
  // switch revalidates this layout so the change is immediate. Admin routes live
  // outside this layout, so the panel stays reachable to lift the freeze.
  const { maintenanceMode, maintenanceMessage } = await getSiteSettings();
  if (maintenanceMode) {
    return <MaintenanceScreen message={maintenanceMessage} />;
  }

  return (
    <>
      <Header />
      {/* pb accounts for the fixed mobile bottom nav */}
      <main className="flex-1 pb-[var(--bottom-safe)] md:pb-0">{children}</main>
      <Footer />
      <MobileNav />
    </>
  );
}
