"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  MapPin,
  Package,
  Pencil,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { getMyAddress } from "@/features/account/customer-data";
import type { Address } from "@/types";

export default function ProfilePage() {
  const { user, loading, logout } = useSession();
  const { openLogin } = useAuthModal();
  const router = useRouter();

  const [address, setAddress] = React.useState<Address | null>(null);
  const [addressLoading, setAddressLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) {
      setAddressLoading(false);
      return;
    }
    let active = true;
    setAddressLoading(true);
    getMyAddress(user.id)
      .then((addr) => {
        if (active) setAddress(addr);
      })
      .catch(() => {
        if (active) setAddress(null);
      })
      .finally(() => {
        if (active) setAddressLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleLogout = React.useCallback(async () => {
    await logout();
    toast.success("You have been logged out.");
    router.push("/");
  }, [logout, router]);

  if (loading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-9 w-48" />
        <div className="mt-8 space-y-6">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
        <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UserIcon className="size-8" />
        </span>
        <h1 className="text-2xl font-semibold">Your account</h1>
        <p className="mt-2 max-w-sm text-base text-muted-foreground">
          Please log in to view your profile, saved address and orders.
        </p>
        <Button size="lg" className="mt-6" onClick={openLogin}>
          Login or Sign up
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold">My Account</h1>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* Profile details */}
        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserIcon className="size-6" />
            </span>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="text-lg font-medium">{user.name || "—"}</p>
            </div>
            <Separator />
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="text-lg font-medium break-words">{user.email}</p>
            </div>
          </CardContent>
        </Card>

        {/* Saved address */}
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary/10 text-secondary-foreground">
                <MapPin className="size-6" />
              </span>
              <CardTitle>Delivery address</CardTitle>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/checkout" aria-label="Edit delivery address">
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {addressLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-5 w-56" />
                <Skeleton className="h-5 w-32" />
              </div>
            ) : address ? (
              <address className="not-italic text-base leading-relaxed">
                <p className="font-medium">{address.fullName}</p>
                <p className="text-muted-foreground">
                  {address.house}, {address.area}
                  {address.landmark ? `, ${address.landmark}` : ""}
                </p>
                <p className="text-muted-foreground">
                  {address.city}, {address.state} — {address.pincode}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Mobile: {address.mobile}
                </p>
              </address>
            ) : (
              <div className="space-y-3">
                <p className="text-base text-muted-foreground">
                  You haven&apos;t saved a delivery address yet.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link href="/checkout">Add address</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Button asChild variant="outline" size="lg" className="justify-start">
          <Link href="/orders">
            <Package className="size-5" /> My Orders
          </Link>
        </Button>
        <Button
          variant="destructive"
          size="lg"
          className="justify-start"
          onClick={() => void handleLogout()}
        >
          <LogOut className="size-5" /> Logout
        </Button>
      </div>
    </div>
  );
}
