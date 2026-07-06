"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Pencil, Trash2, Upload, ImageOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import type { Banner } from "@/types";

interface BannerForm {
  image: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  order: number;
  active: boolean;
}

function emptyForm(order: number): BannerForm {
  return {
    image: "",
    title: "",
    subtitle: "",
    ctaLabel: "",
    ctaLink: "",
    order,
    active: true,
  };
}

function toForm(banner: Banner): BannerForm {
  return {
    image: banner.image,
    title: banner.title,
    subtitle: banner.subtitle ?? "",
    ctaLabel: banner.ctaLabel ?? "",
    ctaLink: banner.ctaLink ?? "",
    order: banner.order,
    active: banner.active,
  };
}

export function BannersManager({
  initialBanners,
  live,
}: {
  initialBanners: Banner[];
  live: boolean;
}) {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function guardLive(): boolean {
    if (!live) {
      toast.error("Editing is not available in demo mode.");
      return false;
    }
    return true;
  }

  async function toggleActive(banner: Banner) {
    if (!guardLive()) return;
    setBusyId(banner.$id);
    try {
      const res = await fetch(`/api/admin/banners/${banner.$id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !banner.active }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; banner?: Banner };
      if (!res.ok || !data.banner) {
        toast.error(data.error ?? "Could not update banner");
        return;
      }
      setBanners((prev) => prev.map((b) => (b.$id === banner.$id ? data.banner! : b)));
      toast.success(data.banner.active ? "Banner shown" : "Banner hidden");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    if (!guardLive()) {
      setDeleteTarget(null);
      return;
    }
    setBusyId(deleteTarget.$id);
    try {
      const res = await fetch(`/api/admin/banners/${deleteTarget.$id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not delete banner");
        return;
      }
      setBanners((prev) => prev.filter((b) => b.$id !== deleteTarget.$id));
      toast.success("Banner deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  function upsertLocal(banner: Banner) {
    setBanners((prev) => {
      const exists = prev.some((b) => b.$id === banner.$id);
      const next = exists
        ? prev.map((b) => (b.$id === banner.$id ? banner : b))
        : [...prev, banner];
      return next.sort((a, b) => a.order - b.order);
    });
  }

  const nextOrder =
    banners.length > 0 ? Math.max(...banners.map((b) => b.order)) + 1 : 1;

  return (
    <>
      <div className="flex justify-end">
        <Button size="lg" onClick={() => setCreating(true)}>
          <Plus className="size-5" aria-hidden="true" />
          Add banner
        </Button>
      </div>

      {banners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-base text-muted-foreground">
            No banners yet. Add one to feature it on the homepage.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-4">
          {banners.map((banner) => (
            <li key={banner.$id}>
              <Card>
                <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
                    {banner.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={banner.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageOff className="size-6 text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-medium text-foreground">{banner.title}</p>
                      <Badge variant="muted">Order {banner.order}</Badge>
                      <Badge variant={banner.active ? "success" : "outline"}>
                        {banner.active ? "Shown" : "Hidden"}
                      </Badge>
                    </div>
                    {banner.subtitle && (
                      <p className="truncate text-sm text-muted-foreground">
                        {banner.subtitle}
                      </p>
                    )}
                    {banner.ctaLabel && (
                      <p className="truncate text-sm text-muted-foreground">
                        Button: {banner.ctaLabel} → {banner.ctaLink || "(no link)"}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                    <label className="tap-target flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-base font-medium">
                      <Checkbox
                        checked={banner.active}
                        disabled={busyId === banner.$id}
                        onCheckedChange={() => toggleActive(banner)}
                        aria-label={banner.active ? "Hide banner" : "Show banner"}
                      />
                      Active
                    </label>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setEditing(banner)}
                      disabled={busyId === banner.$id}
                    >
                      <Pencil className="size-5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="lg"
                      onClick={() => setDeleteTarget(banner)}
                      disabled={busyId === banner.$id}
                    >
                      <Trash2 className="size-5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {/* Create / Edit form dialog */}
      <BannerFormDialog
        open={creating || editing !== null}
        mode={editing ? "edit" : "create"}
        live={live}
        initial={editing ? toForm(editing) : emptyForm(nextOrder)}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={(banner) => {
          upsertLocal(banner);
          setCreating(false);
          setEditing(null);
          router.refresh();
        }}
        bannerId={editing?.$id}
      />

      {/* Delete confirmation */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this banner?</DialogTitle>
            <DialogDescription>
              {deleteTarget ? `"${deleteTarget.title}" ` : "This banner "}
              will be removed from your homepage. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="lg" disabled={busyId === deleteTarget?.$id}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              size="lg"
              onClick={handleDelete}
              disabled={busyId === deleteTarget?.$id}
            >
              {busyId === deleteTarget?.$id && (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              )}
              Delete banner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function BannerFormDialog({
  open,
  mode,
  live,
  initial,
  bannerId,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  live: boolean;
  initial: BannerForm;
  bannerId?: string;
  onClose: () => void;
  onSaved: (banner: Banner) => void;
}) {
  const [form, setForm] = useState<BannerForm>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Reset local state whenever the dialog opens with a different subject.
  const [syncKey, setSyncKey] = useState("");
  const key = `${mode}:${bannerId ?? "new"}:${open}`;
  if (open && key !== syncKey) {
    setForm(initial);
    setSyncKey(key);
  }

  function set<K extends keyof BannerForm>(field: K, value: BannerForm[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!live) {
      toast.error("Uploading is not available in demo mode.");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(
          data.error ??
            "Could not upload image. You can paste an image link below instead.",
        );
        return;
      }
      set("image", data.url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Upload failed. You can paste an image link below instead.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!live) {
      toast.error("Saving is not available in demo mode.");
      return;
    }
    if (!form.image.trim()) {
      toast.error("Please upload an image or paste an image link.");
      return;
    }
    if (!form.title.trim()) {
      toast.error("Please enter a title.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        image: form.image.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        ctaLabel: form.ctaLabel.trim(),
        ctaLink: form.ctaLink.trim(),
        order: form.order,
        active: form.active,
      };
      const res =
        mode === "edit" && bannerId
          ? await fetch(`/api/admin/banners/${bannerId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/admin/banners", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        banner?: Banner;
      };
      if (!res.ok || !data.banner) {
        toast.error(data.error ?? "Could not save banner");
        return;
      }
      toast.success(mode === "edit" ? "Banner updated" : "Banner added");
      onSaved(data.banner);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit banner" : "Add banner"}</DialogTitle>
          <DialogDescription>
            Banners appear as large images at the top of your homepage.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label className="text-base">Image</Label>
            {form.image && (
              <div className="overflow-hidden rounded-md border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.image}
                  alt=""
                  className="h-36 w-full object-cover"
                />
              </div>
            )}
            <div>
              <input
                id="banner-file"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleUpload}
                disabled={uploading || saving}
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                asChild
                disabled={uploading || saving}
              >
                <label htmlFor="banner-file" className="cursor-pointer">
                  {uploading ? (
                    <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="size-5" aria-hidden="true" />
                  )}
                  Upload image
                </label>
              </Button>
            </div>
            <div className="space-y-1">
              <Label htmlFor="banner-image-url" className="text-sm text-muted-foreground">
                or paste an image link
              </Label>
              <Input
                id="banner-image-url"
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={form.image}
                onChange={(e) => set("image", e.target.value)}
                className="text-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="banner-title" className="text-base">
              Title
            </Label>
            <Input
              id="banner-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={120}
              required
              className="text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="banner-subtitle" className="text-base">
              Subtitle (optional)
            </Label>
            <Input
              id="banner-subtitle"
              value={form.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
              maxLength={200}
              className="text-base"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner-cta-label" className="text-base">
                Button text (optional)
              </Label>
              <Input
                id="banner-cta-label"
                value={form.ctaLabel}
                onChange={(e) => set("ctaLabel", e.target.value)}
                maxLength={60}
                placeholder="Shop Now"
                className="text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-cta-link" className="text-base">
                Button link (optional)
              </Label>
              <Input
                id="banner-cta-link"
                value={form.ctaLink}
                onChange={(e) => set("ctaLink", e.target.value)}
                maxLength={300}
                placeholder="/shop"
                className="text-base"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-6">
            <div className="space-y-2">
              <Label htmlFor="banner-order" className="text-base">
                Display order
              </Label>
              <Input
                id="banner-order"
                type="number"
                min={0}
                max={999}
                value={form.order}
                onChange={(e) => set("order", Number(e.target.value))}
                className="w-28 text-base"
              />
            </div>
            <label className="tap-target flex cursor-pointer items-center gap-2 text-base font-medium">
              <Checkbox
                checked={form.active}
                onCheckedChange={(v) => set("active", v === true)}
              />
              Show on homepage
            </label>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" size="lg" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" size="lg" disabled={saving || uploading}>
              {saving && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
              {mode === "edit" ? "Save changes" : "Add banner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
