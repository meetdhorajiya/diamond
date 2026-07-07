"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Power, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { DEFAULT_MAINTENANCE_MESSAGE } from "@/lib/constants";
import type { SiteSettings } from "@/types";

function formatWhen(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function EmergencyFreezeControl({
  initial,
  live,
}: {
  initial: SiteSettings;
  live: boolean;
}) {
  const router = useRouter();
  const [frozen, setFrozen] = useState(initial.maintenanceMode);
  const [savedMessage, setSavedMessage] = useState(
    initial.maintenanceMessage || DEFAULT_MAINTENANCE_MESSAGE,
  );
  const [message, setMessage] = useState(savedMessage);
  const [updatedBy, setUpdatedBy] = useState(initial.updatedByName);
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const messageDirty = message.trim() !== savedMessage.trim();
  const when = formatWhen(updatedAt);

  async function patch(maintenanceMode: boolean): Promise<boolean> {
    if (!live) {
      toast.error("The freeze switch isn't available in demo mode.");
      return false;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maintenanceMode,
          maintenanceMessage: message.trim() || DEFAULT_MAINTENANCE_MESSAGE,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        settings?: SiteSettings;
      };
      if (!res.ok || !data.settings) {
        toast.error(data.error ?? "Could not update site status");
        return false;
      }
      const s = data.settings;
      setFrozen(s.maintenanceMode);
      setSavedMessage(s.maintenanceMessage);
      setMessage(s.maintenanceMessage);
      setUpdatedBy(s.updatedByName);
      setUpdatedAt(s.updatedAt);
      router.refresh();
      return true;
    } catch {
      toast.error("Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleFreeze() {
    const ok = await patch(true);
    if (ok) {
      setConfirmOpen(false);
      toast.success("Store frozen - customers now see the maintenance page.");
    }
  }

  async function handleUnfreeze() {
    const ok = await patch(false);
    if (ok) toast.success("Store is back online.");
  }

  async function handleSaveMessage() {
    const ok = await patch(frozen);
    if (ok) toast.success("Message saved.");
  }

  return (
    <div className="space-y-6">
      {/* Live status banner */}
      <Card className={frozen ? "border-destructive" : "border-emerald-500/50"}>
        <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
          <div
            className={`flex size-14 shrink-0 items-center justify-center rounded-full ${
              frozen ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-600"
            }`}
            aria-hidden="true"
          >
            {frozen ? <TriangleAlert className="size-7" /> : <ShieldCheck className="size-7" />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold">Storefront is</span>
              <Badge variant={frozen ? "destructive" : "success"}>
                {frozen ? "Frozen - offline" : "Live"}
              </Badge>
            </div>
            <p className="mt-1 text-base text-muted-foreground">
              {frozen
                ? "Customers can't shop right now - they see the maintenance page."
                : "Customers can browse and order normally."}
            </p>
            {when && (
              <p className="mt-1 text-xs text-muted-foreground">
                Last changed {when}
                {updatedBy ? ` by ${updatedBy}` : ""}.
              </p>
            )}
          </div>

          <div className="shrink-0">
            {frozen ? (
              <Button size="lg" onClick={handleUnfreeze} disabled={busy || !live}>
                {busy ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Power className="size-5" aria-hidden="true" />
                )}
                Bring store back online
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="lg"
                onClick={() => setConfirmOpen(true)}
                disabled={busy || !live}
              >
                <Power className="size-5" aria-hidden="true" />
                Freeze the store
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Customer message editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Message shown to customers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="maintenance-message" className="sr-only">
            Maintenance message
          </Label>
          <Textarea
            id="maintenance-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={300}
            rows={3}
            className="text-base"
            placeholder={DEFAULT_MAINTENANCE_MESSAGE}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {message.trim().length}/300 characters. This appears on the maintenance page.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveMessage}
              disabled={busy || !live || !messageDirty || message.trim().length === 0}
            >
              {busy && messageDirty && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              Save message
            </Button>
          </div>
        </CardContent>
      </Card>

      {!live && (
        <p className="text-sm text-muted-foreground">
          The database is not configured, so the freeze switch is read-only in this demo.
        </p>
      )}

      {/* Freeze confirmation */}
      <Dialog open={confirmOpen} onOpenChange={(o) => !o && !busy && setConfirmOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-destructive" aria-hidden="true" />
              Freeze the store now?
            </DialogTitle>
            <DialogDescription>
              Every customer will immediately be shown the maintenance page and
              can&apos;t browse or place orders until you bring the store back
              online. The admin panel stays available.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground">
            {message.trim() || DEFAULT_MAINTENANCE_MESSAGE}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" size="lg" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={handleFreeze}
              disabled={busy}
            >
              {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
              Freeze now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
