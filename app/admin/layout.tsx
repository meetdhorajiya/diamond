import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tebha Admin",
  robots: { index: false, follow: false },
};

/**
 * Root admin layout. Intentionally minimal - no store header/footer. The login
 * page renders directly under this; every other admin page is wrapped again by
 * the guarded (protected) layout.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-background text-foreground">{children}</div>;
}
