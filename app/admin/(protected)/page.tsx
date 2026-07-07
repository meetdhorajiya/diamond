import Link from "next/link";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { getDashboardStats } from "@/services/admin-stats";
import { formatINR } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DashboardCharts } from "@/features/admin/dashboard-charts";
import { DashboardRefreshButton } from "@/features/admin/dashboard-refresh-button";

export const dynamic = "force-dynamic";

function KpiCard({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  sub?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-5">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="truncate text-2xl font-semibold">{value}</p>
          {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-base text-muted-foreground">
            Overview of your store performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!stats.live && (
            <Badge variant="muted">Demo data — Appwrite not configured</Badge>
          )}
          <DashboardRefreshButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total revenue"
          value={formatINR(stats.totalRevenue)}
          icon={IndianRupee}
          sub={`${stats.paidOrderCount} paid orders`}
        />
        <KpiCard
          label="Orders"
          value={stats.orderCount.toLocaleString("en-IN")}
          icon={ShoppingBag}
        />
        <KpiCard
          label="Products"
          value={stats.productCount.toLocaleString("en-IN")}
          icon={Package}
        />
        <KpiCard
          label="Customers"
          value={stats.customerCount.toLocaleString("en-IN")}
          icon={Users}
        />
      </div>

      <DashboardCharts
        dailySales={stats.dailySales}
        monthlyRevenue={stats.monthlyRevenue}
        orderStatusBreakdown={stats.orderStatusBreakdown}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <TrendingUp className="size-5 text-primary" aria-hidden="true" />
            <CardTitle className="text-lg">Top sellers</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topSellers.length === 0 ? (
              <p className="text-base text-muted-foreground">No sales yet.</p>
            ) : (
              <ul className="space-y-3">
                {stats.topSellers.map((p, i) => (
                  <li key={p.productId} className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-base font-medium">
                      {p.name}
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {p.qty} sold
                    </span>
                    <span className="shrink-0 text-base font-semibold">
                      {formatINR(p.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-gold" aria-hidden="true" />
              <CardTitle className="text-lg">Low stock</CardTitle>
            </div>
            <Link
              href="/admin/products"
              className="text-sm font-medium text-primary hover:underline"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {stats.lowStock.length === 0 ? (
              <p className="text-base text-muted-foreground">
                All products are well stocked.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {stats.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-base font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.sku}</p>
                    </div>
                    <Badge variant={p.stock === 0 ? "destructive" : "gold"}>
                      {p.stock} left
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Separator />
      <p className="text-center text-xs text-muted-foreground">
        Tebha Admin · figures reflect paid orders only
      </p>
    </div>
  );
}
